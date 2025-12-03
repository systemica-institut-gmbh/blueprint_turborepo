import { createHash } from "crypto";

import { getFirstHeaderValue, normalizeHeaders } from "../utils/headers";
import { isRestrictedIp, normalizeIpLiteral } from "../utils/ip";
import { verifySignature } from "../utils/signatures";

const DEFAULT_TOLERANCE_SECONDS = 300;
const DEFAULT_IDEMPOTENCY_TTL_SECONDS = 60 * 60;
const DEFAULT_IDEMPOTENCY_CACHE_MAX_ENTRIES = 10_000;
const DEFAULT_IDEMPOTENCY_CACHE_SWEEP_MS = 30_000;
const DEFAULT_ALLOWED_METHODS: Array<"POST" | "PUT"> = ["POST"];
const DEFAULT_DENY_PRIVATE_NETWORKS = true;
const DEFAULT_TRUSTED_HEADERS = [
  "cf-connecting-ip",
  "x-real-ip",
  "x-forwarded-for",
];
const DEFAULT_SIGNATURE_HEADER = "x-webhook-signature";
const DEFAULT_TIMESTAMP_HEADER = "x-webhook-timestamp";

export type DuplicateDecision = "drop" | "log" | "reprocess";

export interface DuplicateStoreCheckResult {
  first: boolean;
  ttlMsRemaining?: number;
}

export interface DuplicateStoreStats {
  windowMs: number;
  keys: number;
}

export interface DuplicateStore {
  checkAndMark(
    key: string,
    ttlMs: number,
    scope?: string,
  ): Promise<boolean | DuplicateStoreCheckResult>;
  release?(key: string, scope?: string): Promise<void>;
  getStats?(): Promise<DuplicateStoreStats>;
}

interface InMemoryDuplicateStoreOptions {
  maxEntries: number;
  sweepIntervalMs: number;
}

function createInMemoryDuplicateStore(
  options: InMemoryDuplicateStoreOptions,
): DuplicateStore {
  const { maxEntries, sweepIntervalMs } = options;
  const store = new Map<string, number>();
  let lastSweepMs = 0;

  const compositeKey = (key: string, scope?: string) =>
    scope ? `${scope}::${key}` : key;

  const sweepExpired = (now: number) => {
    if (now - lastSweepMs < sweepIntervalMs) {
      return;
    }
    lastSweepMs = now;
    for (const [key, expiresAt] of store) {
      if (expiresAt <= now) {
        store.delete(key);
      }
    }
  };

  const pruneToSize = () => {
    while (store.size > maxEntries) {
      const first = store.keys().next().value;
      if (!first) {
        break;
      }
      store.delete(first);
    }
  };

  return {
    async checkAndMark(key: string, ttlMs: number, scope?: string) {
      const now = Date.now();
      sweepExpired(now);

      if (ttlMs <= 0) {
        const composite = compositeKey(key, scope);
        store.delete(composite);
        return { first: true };
      }

      const composite = compositeKey(key, scope);
      const existing = store.get(composite);
      if (existing && existing > now) {
        return { first: false, ttlMsRemaining: existing - now };
      }

      store.set(composite, now + ttlMs);
      pruneToSize();
      return { first: true };
    },
    async release(key: string, scope?: string) {
      store.delete(compositeKey(key, scope));
    },
    async getStats() {
      return {
        windowMs: options.sweepIntervalMs,
        keys: store.size,
      };
    },
  };
}

export interface SignatureVerifierContext {
  secret: string;
  payload: string;
  signature: string;
  timestamp: number;
  headers: Record<string, string | string[]>;
}

export type SignatureVerifier = (
  ctx: SignatureVerifierContext,
) => boolean | Promise<boolean>;

export interface DedupeContext<TPayload> {
  payload: TPayload;
  rawBody: string;
  metadata: RequestMetadata;
  explicitKey?: string | null;
}

export interface DedupePolicy<TPayload> {
  windowMs?: number;
  keyFn?: (ctx: DedupeContext<TPayload>) => string;
  scopeFn?: (ctx: DedupeContext<TPayload>) => string | undefined;
  onDuplicate?: (
    ctx: DedupeContext<TPayload> & {
      headers: Record<string, string | string[]>;
      ttlMsRemaining?: number;
    },
  ) => Promise<DuplicateDecision> | DuplicateDecision;
}

export interface WebhookHandlerOptions<TPayload> {
  secret: string;
  payloadParser: (body: string) => TPayload;
  getIdempotencyKey?: (payload: TPayload) => string | null | undefined;
  signatureHeader?: string;
  timestampHeader?: string;
  verifySignature?: SignatureVerifier;
  toleranceSeconds?: number;
  onEvent: (payload: TPayload) => Promise<void> | void;
  logger?: WebhookLogger<TPayload>;
  idempotencyTtlSeconds?: number;
  idempotencyCacheMaxEntries?: number;
  idempotencyCacheSweepMs?: number;
  allowedMethods?: Array<"POST" | "PUT">;
  allowedIps?: string[];
  trustedForwardedHeaders?: string[] | string;
  denyPrivateNetworks?: boolean;
  duplicateStore?: DuplicateStore;
  dedupePolicy?: DedupePolicy<TPayload>;
}

export type WebhookHandler<_TPayload> = (
  body: string,
  headers: Headers | Record<string, string | string[]>,
  req?: RequestLike,
) => Promise<Response>;

export interface WebhookLogger<TPayload> {
  onSuccess?: (ctx: {
    payload: TPayload;
    headers: Record<string, string | string[]>;
    duplicate: boolean;
    ttlSecondsRemaining?: number;
    ttlSecondsStored?: number;
    metadata?: RequestMetadata;
  }) => void;
  onError?: (ctx: {
    reason:
      | "missing-signature"
      | "invalid-timestamp"
      | "timestamp-outside-tolerance"
      | "invalid-signature"
      | "invalid-payload"
      | "handler-error"
      | "method-not-allowed"
      | "forbidden-ip"
      | "forbidden-ip-forwarded-disabled";
    status: number;
    headers: Record<string, string | string[]>;
    error?: unknown;
    metadata?: RequestMetadata;
  }) => void;
}

export interface RequestMetadata {
  method: string;
  remoteIp?: string;
}

type RequestLike =
  | Request
  | {
      text(): Promise<string>;
      headers: Headers | Record<string, string | string[]>;
      method?: string;
      cf?: { connectingIp?: string };
      remoteAddress?: string;
      socket?: { remoteAddress?: string };
    };

function resolveRequestMetadata<TPayload>(
  req: RequestLike,
  normalizedHeaders: Record<string, string | string[]>,
  options: WebhookHandlerOptions<TPayload>,
  trustedHeaderValues: string[] | undefined,
): RequestMetadata {
  const method = ("method" in req && req.method) || "POST";

  const headerCandidates =
    trustedHeaderValues === undefined
      ? DEFAULT_TRUSTED_HEADERS
      : trustedHeaderValues;

  let candidateForwarded: string | undefined;
  for (const header of headerCandidates) {
    const key = header.toLowerCase();
    if (!key) continue;
    const value = getFirstHeaderValue(normalizedHeaders[key]);
    if (!value) continue;
    const first = value.split(",")[0]?.trim();
    if (first) {
      candidateForwarded = first;
      break;
    }
  }

  const cfIp =
    "cf" in req && req.cf?.connectingIp ? req.cf.connectingIp : undefined;
  const socketIp =
    "socket" in req && req.socket?.remoteAddress
      ? req.socket.remoteAddress
      : undefined;
  const legacyRemote =
    "remoteAddress" in req && typeof req.remoteAddress === "string"
      ? req.remoteAddress
      : undefined;

  const remoteIp =
    candidateForwarded || cfIp || socketIp || legacyRemote || undefined;

  return { method, remoteIp };
}

export function createWebhookHandler<TPayload>(
  options: WebhookHandlerOptions<TPayload>,
): WebhookHandler<TPayload> {
  const {
    secret: rawSecret,
    toleranceSeconds = DEFAULT_TOLERANCE_SECONDS,
    onEvent,
    logger,
    idempotencyTtlSeconds = DEFAULT_IDEMPOTENCY_TTL_SECONDS,
    idempotencyCacheMaxEntries = DEFAULT_IDEMPOTENCY_CACHE_MAX_ENTRIES,
    idempotencyCacheSweepMs = DEFAULT_IDEMPOTENCY_CACHE_SWEEP_MS,
    payloadParser,
    signatureHeader = DEFAULT_SIGNATURE_HEADER,
    timestampHeader = DEFAULT_TIMESTAMP_HEADER,
    verifySignature: signatureVerifier,
    getIdempotencyKey = (payload: TPayload) =>
      (payload as { idempotency_key?: string })?.idempotency_key ?? null,
  } = options;

  if (typeof rawSecret !== "string" || rawSecret.trim().length === 0) {
    throw new Error("Webhook secret must be a non-empty string");
  }

  const secret = rawSecret.trim();

  const fallbackStore = createInMemoryDuplicateStore({
    maxEntries: idempotencyCacheMaxEntries,
    sweepIntervalMs: idempotencyCacheSweepMs,
  });

  const defaultSignatureVerifier: SignatureVerifier = ({
    secret: sigSecret,
    payload: sigPayload,
    signature: sig,
    timestamp: sigTimestamp,
  }) =>
    verifySignature({
      secret: sigSecret,
      payload: sigPayload,
      signature: sig,
      timestamp: sigTimestamp,
    });

  const effectiveVerifier = signatureVerifier ?? defaultSignatureVerifier;

  return async function handle(
    body: string,
    headers: Headers | Record<string, string | string[]> | undefined,
    req?: RequestLike,
  ) {
    const normalizedHeaders = normalizeHeaders(headers ?? {});

    const trustedForwardedRaw = options.trustedForwardedHeaders;
    const trustedForwardedValues = Array.isArray(trustedForwardedRaw)
      ? trustedForwardedRaw
      : typeof trustedForwardedRaw === "string"
        ? trustedForwardedRaw
            .split(",")
            .map((entry) => entry.trim())
            .filter(Boolean)
        : undefined;

    const forwardedValidationDisabled =
      Array.isArray(trustedForwardedValues) &&
      trustedForwardedValues.length === 0;

    const metadata = resolveRequestMetadata(
      req ?? ({ headers } as RequestLike),
      normalizedHeaders,
      options,
      forwardedValidationDisabled ? [] : trustedForwardedValues,
    );

    const allowedMethods = options.allowedMethods ?? DEFAULT_ALLOWED_METHODS;
    const allowedUpper = allowedMethods.map(
      (method) => method.toUpperCase() as "POST" | "PUT",
    );
    if (
      !allowedUpper.includes(metadata.method.toUpperCase() as "POST" | "PUT")
    ) {
      logger?.onError?.({
        reason: "method-not-allowed",
        status: 405,
        headers: normalizedHeaders,
        metadata,
      });
      return new Response("Method not allowed", {
        status: 405,
        headers: { Allow: allowedUpper.join(", ") },
      });
    }

    const denyPrivate =
      options.denyPrivateNetworks ?? DEFAULT_DENY_PRIVATE_NETWORKS;
    const remoteIp = metadata.remoteIp
      ? normalizeIpLiteral(metadata.remoteIp)
      : undefined;
    const allowIps = (options.allowedIps ?? []).map((ip) =>
      normalizeIpLiteral(ip),
    );
    if (
      denyPrivate &&
      remoteIp &&
      isRestrictedIp(remoteIp) &&
      !allowIps.includes(remoteIp)
    ) {
      const logReason = forwardedValidationDisabled
        ? "forbidden-ip-forwarded-disabled"
        : "forbidden-ip";
      const message = forwardedValidationDisabled
        ? "Forbidden: forwarded headers disabled and no trusted remote IP"
        : "Forbidden";
      logger?.onError?.({
        reason: logReason,
        status: 403,
        headers: normalizedHeaders,
        metadata,
      });
      return new Response(message, { status: 403 });
    }

    const signatureHeaderKey = signatureHeader.toLowerCase();
    const timestampHeaderKey = timestampHeader.toLowerCase();

    const trimmedSignature = getFirstHeaderValue(
      normalizedHeaders[signatureHeaderKey],
    );
    const trimmedTimestamp = getFirstHeaderValue(
      normalizedHeaders[timestampHeaderKey],
    );

    if (!trimmedSignature || !trimmedTimestamp) {
      logger?.onError?.({
        reason: "missing-signature",
        status: 400,
        headers: normalizedHeaders,
        metadata,
      });
      return new Response("Missing signature headers", { status: 400 });
    }

    const timestamp = Number(trimmedTimestamp);
    if (!Number.isFinite(timestamp)) {
      logger?.onError?.({
        reason: "invalid-timestamp",
        status: 400,
        headers: normalizedHeaders,
        metadata,
      });
      return new Response("Invalid timestamp", { status: 400 });
    }

    const ageSeconds = Math.abs(Date.now() / 1000 - timestamp);
    if (ageSeconds > toleranceSeconds) {
      logger?.onError?.({
        reason: "timestamp-outside-tolerance",
        status: 400,
        headers: normalizedHeaders,
        metadata,
      });
      return new Response("Webhook timestamp outside tolerance", {
        status: 400,
      });
    }

    const valid = await effectiveVerifier({
      secret,
      payload: body,
      signature: trimmedSignature,
      timestamp,
      headers: normalizedHeaders,
    });

    if (!valid) {
      logger?.onError?.({
        reason: "invalid-signature",
        status: 400,
        headers: normalizedHeaders,
        metadata,
      });
      return new Response("Invalid signature", { status: 400 });
    }

    let payload: TPayload;
    try {
      payload = payloadParser(body);
    } catch (error) {
      logger?.onError?.({
        reason: "invalid-payload",
        status: 400,
        headers: normalizedHeaders,
        error,
        metadata,
      });
      return new Response("Invalid payload", { status: 400 });
    }

    const idempotencyKey = getIdempotencyKey(payload);

    if (!idempotencyKey) {
      logger?.onError?.({
        reason: "invalid-payload",
        status: 400,
        headers: normalizedHeaders,
        metadata,
      });
      return new Response("Missing idempotency key", { status: 400 });
    }

    const dedupePolicy = options.dedupePolicy ?? {};
    const windowMs = dedupePolicy.windowMs ?? idempotencyTtlSeconds * 1000;
    const keyFn =
      dedupePolicy.keyFn ??
      ((ctx: DedupeContext<TPayload>) => {
        if (ctx.explicitKey && ctx.explicitKey.trim().length > 0) {
          return ctx.explicitKey;
        }
        return createHash("sha256").update(ctx.rawBody).digest("hex");
      });
    const scopeFn = dedupePolicy.scopeFn ?? (() => undefined);

    const dedupeCtx: DedupeContext<TPayload> = {
      payload,
      rawBody: body,
      metadata,
      explicitKey: idempotencyKey,
    };

    const dedupeStore = options.duplicateStore ?? fallbackStore;

    const resolvedKey = keyFn(dedupeCtx);
    const scope = scopeFn(dedupeCtx);

    const duplicateResult = await dedupeStore.checkAndMark(
      resolvedKey,
      windowMs,
      scope,
    );

    const normalizedDuplicateResult: DuplicateStoreCheckResult =
      typeof duplicateResult === "boolean"
        ? { first: duplicateResult }
        : duplicateResult;

    if (!normalizedDuplicateResult.first) {
      const decision = dedupePolicy.onDuplicate
        ? await dedupePolicy.onDuplicate({
            ...dedupeCtx,
            headers: normalizedHeaders,
            ttlMsRemaining: normalizedDuplicateResult.ttlMsRemaining,
          })
        : "drop";

      logger?.onSuccess?.({
        payload,
        headers: normalizedHeaders,
        duplicate: true,
        ttlSecondsRemaining: normalizedDuplicateResult.ttlMsRemaining
          ? normalizedDuplicateResult.ttlMsRemaining / 1000
          : undefined,
        metadata,
      });

      switch (decision) {
        case "reprocess":
          break;
        case "log":
        case "drop":
        default:
          return new Response(null, { status: 200 });
      }
    }

    const releaseOnFailure = async () => {
      if (dedupeStore.release) {
        try {
          await dedupeStore.release(resolvedKey, scope);
        } catch {
          // best effort release; swallow errors to avoid masking handler issues
        }
      }
    };

    try {
      await onEvent(payload);
    } catch (error) {
      await releaseOnFailure();
      logger?.onError?.({
        reason: "handler-error",
        status: 500,
        headers: normalizedHeaders,
        error,
        metadata,
      });
      return new Response("Webhook handler error", { status: 500 });
    }

    logger?.onSuccess?.({
      payload,
      headers: normalizedHeaders,
      duplicate: false,
      ttlSecondsStored: idempotencyTtlSeconds,
      metadata,
    });

    return new Response(null, { status: 200 });
  };
}
