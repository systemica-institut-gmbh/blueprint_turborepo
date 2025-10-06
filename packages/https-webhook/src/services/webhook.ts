import {
  fileApiWebhookPayloadSchema,
  type FileApiWebhookPayload,
} from "../schemas/webhook";
import { getFirstHeaderValue, normalizeHeaders } from "../utils/headers";
import { isRestrictedIp, normalizeIpLiteral } from "../utils/ip";
import { verifySignature } from "../utils/signatures";

const DEFAULT_TOLERANCE_SECONDS = 300;
const DEFAULT_IDEMPOTENCY_TTL_SECONDS = 60 * 60;
const DEFAULT_IDEMPOTENCY_CACHE_MAX_ENTRIES = 10_000;
const DEFAULT_IDEMPOTENCY_CACHE_SWEEP_MS = 30_000;
const DEFAULT_ALLOWED_METHODS: Array<"POST" | "PUT"> = ["POST"];
const DEFAULT_DENY_PRIVATE_NETWORKS = true;
const DEFAULT_FORWARDED_HEADER = "x-forwarded-for";
const DEFAULT_TRUSTED_HEADERS = [
  "cf-connecting-ip",
  "x-real-ip",
  "x-forwarded-for",
];

export interface DuplicateCheckOutcome {
  duplicate: boolean;
  ttlMsRemaining?: number;
}

interface InMemoryDuplicateTrackerOptions {
  maxEntries: number;
  sweepIntervalMs: number;
}

function createInMemoryDuplicateTracker(
  options: InMemoryDuplicateTrackerOptions,
) {
  const { maxEntries, sweepIntervalMs } = options;
  const store = new Map<string, number>();
  let lastSweep = 0;

  const sweepExpired = (now: number) => {
    if (now - lastSweep < sweepIntervalMs) {
      return;
    }
    lastSweep = now;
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
    check: async (id: string): Promise<DuplicateCheckOutcome> => {
      const now = Date.now();
      sweepExpired(now);
      const expiresAt = store.get(id);
      if (!expiresAt) {
        return { duplicate: false };
      }
      if (expiresAt <= now) {
        store.delete(id);
        return { duplicate: false };
      }
      return { duplicate: true, ttlMsRemaining: expiresAt - now };
    },
    reserve: async (
      id: string,
      ttlSeconds: number,
    ): Promise<DuplicateCheckOutcome> => {
      const now = Date.now();
      sweepExpired(now);
      const existing = store.get(id);
      if (existing && existing > now) {
        return {
          duplicate: true,
          ttlMsRemaining: existing - now,
        };
      }
      store.set(id, now + ttlSeconds * 1000);
      pruneToSize();
      return { duplicate: false };
    },
    release: async (id: string) => {
      store.delete(id);
    },
    mark: async (id: string, ttlSeconds: number) => {
      const now = Date.now();
      sweepExpired(now);
      store.set(id, now + ttlSeconds * 1000);
      pruneToSize();
    },
  };
}

export interface WebhookHandlerOptions {
  secret: string;
  toleranceSeconds?: number;
  onEvent: (payload: FileApiWebhookPayload) => Promise<void> | void;
  checkDuplicate?: (id: string) => Promise<boolean | DuplicateCheckOutcome>;
  markDuplicate?: (id: string, ttlSeconds: number) => Promise<void>;
  reserveDuplicate?: (
    id: string,
    ttlSeconds: number,
  ) => Promise<boolean | DuplicateCheckOutcome>;
  releaseDuplicate?: (id: string) => Promise<void>;
  logger?: WebhookLogger;
  idempotencyTtlSeconds?: number;
  idempotencyCacheMaxEntries?: number;
  idempotencyCacheSweepMs?: number;
  allowedMethods?: Array<"POST" | "PUT">;
  allowedIps?: string[];
  forwardedHeader?: string;
  trustedForwardedHeaders?: string[] | string;
  denyPrivateNetworks?: boolean;
}

export type WebhookHandler = (
  body: string,
  headers: Headers | Record<string, string | string[]>,
  req?: RequestLike,
) => Promise<Response>;

export interface WebhookLogger {
  onSuccess?: (ctx: {
    payload: FileApiWebhookPayload;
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
      | "invalid-json"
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

function resolveRequestMetadata(
  req: RequestLike,
  normalizedHeaders: Record<string, string | string[]>,
  options: WebhookHandlerOptions,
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

export function createWebhookHandler(
  options: WebhookHandlerOptions,
): WebhookHandler {
  const {
    secret: rawSecret,
    toleranceSeconds = DEFAULT_TOLERANCE_SECONDS,
    onEvent,
    logger,
    idempotencyTtlSeconds = DEFAULT_IDEMPOTENCY_TTL_SECONDS,
    idempotencyCacheMaxEntries = DEFAULT_IDEMPOTENCY_CACHE_MAX_ENTRIES,
    idempotencyCacheSweepMs = DEFAULT_IDEMPOTENCY_CACHE_SWEEP_MS,
  } = options;

  if (typeof rawSecret !== "string" || rawSecret.trim().length === 0) {
    throw new Error("Webhook secret must be a non-empty string");
  }

  const secret = rawSecret;

  const fallbackTracker = createInMemoryDuplicateTracker({
    maxEntries: idempotencyCacheMaxEntries,
    sweepIntervalMs: idempotencyCacheSweepMs,
  });

  const normalizeDuplicateOutcome = (
    result: boolean | DuplicateCheckOutcome,
  ): DuplicateCheckOutcome => {
    return typeof result === "boolean" ? { duplicate: result } : result;
  };

  const hasCustomDuplicateLogic = Boolean(
    options.checkDuplicate ||
      options.markDuplicate ||
      options.reserveDuplicate ||
      options.releaseDuplicate,
  );

  const checkDuplicate = options.checkDuplicate
    ? async (id: string): Promise<DuplicateCheckOutcome> => {
        const result = await options.checkDuplicate!(id);
        return normalizeDuplicateOutcome(result);
      }
    : fallbackTracker.check;
  const markDuplicate = options.markDuplicate ?? fallbackTracker.mark;
  const reserveDuplicate = options.reserveDuplicate
    ? async (
        id: string,
        ttlSeconds: number,
      ): Promise<DuplicateCheckOutcome> => {
        const result = await options.reserveDuplicate!(id, ttlSeconds);
        return normalizeDuplicateOutcome(result);
      }
    : hasCustomDuplicateLogic
      ? undefined
      : fallbackTracker.reserve;
  const releaseDuplicate = options.releaseDuplicate
    ? async (id: string) => {
        await options.releaseDuplicate!(id);
      }
    : hasCustomDuplicateLogic
      ? undefined
      : fallbackTracker.release;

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

    const trimmedSignature = getFirstHeaderValue(
      normalizedHeaders["x-fileapi-signature"],
    );
    const trimmedTimestamp = getFirstHeaderValue(
      normalizedHeaders["x-fileapi-timestamp"],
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

    const valid = verifySignature({
      secret,
      payload: body,
      signature: trimmedSignature,
      timestamp,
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

    let parsedBody: unknown;
    try {
      parsedBody = JSON.parse(body);
    } catch (error) {
      logger?.onError?.({
        reason: "invalid-json",
        status: 400,
        headers: normalizedHeaders,
        error,
        metadata,
      });
      return new Response("Invalid JSON", { status: 400 });
    }

    const parsed = fileApiWebhookPayloadSchema.safeParse(parsedBody);
    if (!parsed.success) {
      logger?.onError?.({
        reason: "invalid-payload",
        status: 400,
        headers: normalizedHeaders,
        error: parsed.error,
        metadata,
      });
      return new Response("Invalid payload", { status: 400 });
    }

    const payload = parsed.data;

    const useReservationFlow = Boolean(reserveDuplicate && releaseDuplicate);

    const duplicateOutcome = useReservationFlow
      ? await reserveDuplicate!(payload.idempotency_key, idempotencyTtlSeconds)
      : await checkDuplicate(payload.idempotency_key);

    if (duplicateOutcome.duplicate) {
      logger?.onSuccess?.({
        payload,
        headers: normalizedHeaders,
        duplicate: true,
        ttlSecondsRemaining: duplicateOutcome.ttlMsRemaining
          ? duplicateOutcome.ttlMsRemaining / 1000
          : undefined,
        metadata,
      });
      return new Response(null, { status: 200 });
    }

    const releaseOnFailure = async () => {
      if (useReservationFlow) {
        try {
          await releaseDuplicate!(payload.idempotency_key);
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
    await markDuplicate(payload.idempotency_key, idempotencyTtlSeconds);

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
