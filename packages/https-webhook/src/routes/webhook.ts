import type { Hono } from "hono";
import type { z } from "zod";
import { describeRoute } from "hono-openapi";
import { zValidator } from "@hono/zod-validator";

import {
  createWebhookHandler,
  type WebhookHandlerOptions,
  type WebhookHandler,
} from "../services/webhook";
import { normalizeHeaders, type NormalizedHeaders } from "../utils/headers";

const DEFAULT_MAX_REDIRECT_HOPS = 2;

export interface DeliveryEvaluation {
  status: number;
  headers: Record<string, string>;
  body: string | null;
}

export type SuccessEvaluator = (result: DeliveryEvaluation) => boolean;

export interface RedirectFollowPolicy {
  enabled: boolean;
  maxHops?: number;
  allowlist?: string[];
}

export interface DeliveryPolicy {
  success?: SuccessEvaluator;
  retryDecider?: (status: number) => boolean;
  followRedirects?: RedirectFollowPolicy;
}

export interface DeliveryResult extends DeliveryEvaluation {
  ackOnly: boolean;
  retryable: boolean;
  redirectHops: number;
  success: boolean;
}

const DEFAULT_SUCCESS_EVALUATOR: SuccessEvaluator = ({ status }) =>
  status >= 200 && status <= 299;

const DEFAULT_RETRYABLE_STATUSES = new Set([408, 409, 425, 429]);

const isRetryableStatus = (status: number): boolean =>
  DEFAULT_RETRYABLE_STATUSES.has(status) || status >= 500;

const METHODS_WITH_BODY = new Set(["POST", "PUT", "PATCH", "DELETE"]);

type RedirectHeaderSource =
  | Headers
  | Record<string, string | string[]>
  | undefined;

const APPENDABLE_HEADER_BLOCKLIST = new Set(["host", "content-length"]);

const appendHeaderValue = (target: Headers, key: string, value: string) => {
  if (!value) return;
  const normalized = key.toLowerCase();
  if (APPENDABLE_HEADER_BLOCKLIST.has(normalized)) {
    return;
  }
  target.append(key, value);
};

const cloneHeadersForRedirect = (source: RedirectHeaderSource): Headers => {
  const target = new Headers();
  if (!source) {
    return target;
  }

  if (source instanceof Headers) {
    source.forEach((value, key) => {
      appendHeaderValue(target, key, value);
    });
    return target;
  }

  for (const [key, value] of Object.entries(source)) {
    if (Array.isArray(value)) {
      for (const entry of value) {
        appendHeaderValue(target, key, entry);
      }
    } else if (value) {
      appendHeaderValue(target, key, value);
    }
  }

  return target;
};

const convertNormalizedToHeaders = (source: NormalizedHeaders): Headers => {
  const headers = new Headers();
  for (const [key, value] of Object.entries(source)) {
    if (Array.isArray(value)) {
      for (const entry of value) {
        if (!entry) continue;
        headers.append(key, entry);
      }
    } else if (value) {
      headers.append(key, value);
    }
  }
  return headers;
};

const headersToRecord = (headers: Headers): Record<string, string> => {
  const record: Record<string, string> = {};
  headers.forEach((value, key) => {
    record[key] = value;
  });
  return record;
};

const canSendBody = (method: string | undefined): boolean => {
  if (!method) return false;
  return METHODS_WITH_BODY.has(method.toUpperCase());
};

interface RedirectRequestSnapshot {
  url?: string;
  method?: string;
  headers?: RedirectHeaderSource;
}

interface ResolveResponseOptions {
  rawBody: string;
  request: RedirectRequestSnapshot;
  initialResponse: Response;
  policy?: DeliveryPolicy;
}

interface ResolvedResponse {
  response: Response;
  hops: number;
}

const parseUrlOrNull = (value: string | undefined): URL | null => {
  if (!value) {
    return null;
  }
  try {
    return new URL(value);
  } catch {
    return null;
  }
};

async function followRedirectsIfNeeded({
  rawBody,
  request,
  initialResponse,
  policy,
}: ResolveResponseOptions): Promise<ResolvedResponse> {
  const settings = policy?.followRedirects;
  if (!settings?.enabled) {
    return { response: initialResponse, hops: 0 };
  }

  let current = initialResponse;
  let hops = 0;
  const maxHops = settings.maxHops ?? DEFAULT_MAX_REDIRECT_HOPS;
  const originUrl = parseUrlOrNull(request.url);
  if (!originUrl) {
    return { response: initialResponse, hops: 0 };
  }

  const isAllowedTarget = (target: URL): boolean => {
    if (!settings.allowlist || settings.allowlist.length === 0) {
      return target.origin === originUrl.origin;
    }

    return settings.allowlist.some((entry) => {
      try {
        const value = new URL(entry, originUrl.origin);
        return value.host === target.host;
      } catch {
        return entry === target.host;
      }
    });
  };

  while (hops < maxHops && current.status >= 300 && current.status < 400) {
    const location = current.headers.get("location");
    if (!location) {
      break;
    }

    let targetUrl: URL;
    try {
      targetUrl = new URL(location, originUrl);
    } catch {
      break;
    }

    if (!isAllowedTarget(targetUrl)) {
      break;
    }

    const method = request.method ?? "POST";
    const init: RequestInit = {
      method,
      headers: cloneHeadersForRedirect(request.headers),
      redirect: "manual",
    };

    if (canSendBody(method)) {
      init.body = rawBody;
    }

    const redirectedResponse = await fetch(targetUrl, init);
    current = redirectedResponse;
    hops += 1;
  }

  return { response: current, hops };
}

const evaluateDelivery = async (
  resolved: Response,
  policy: DeliveryPolicy | undefined,
  redirectHops: number,
): Promise<DeliveryResult> => {
  const bodyText = await resolved.text();
  const body = bodyText.length ? bodyText : null;
  const evaluation: DeliveryEvaluation = {
    status: resolved.status,
    headers: headersToRecord(resolved.headers),
    body,
  };

  const successEvaluator = policy?.success ?? DEFAULT_SUCCESS_EVALUATOR;
  const success = successEvaluator(evaluation);

  const retryDecider = policy?.retryDecider ?? isRetryableStatus;
  const retryable = retryDecider(resolved.status);

  return {
    ...evaluation,
    ackOnly: resolved.status === 202,
    retryable,
    redirectHops,
    success,
  };
};

export interface WebhookRouteOptions<TPayload>
  extends Omit<WebhookHandlerOptions<TPayload>, "onEvent"> {
  onEvent?: WebhookHandlerOptions<TPayload>["onEvent"];
  payloadSchema?: z.ZodType<TPayload>;
  getIdempotencyKey?: WebhookHandlerOptions<TPayload>["getIdempotencyKey"];
  deliveryPolicy?: DeliveryPolicy;
}

export function createWebhookRoute<TPayload>(
  options: WebhookRouteOptions<TPayload>,
) {
  const {
    payloadParser,
    payloadSchema,
    getIdempotencyKey,
    deliveryPolicy,
    ...rest
  } = options;

  const effectiveParser =
    payloadParser ??
    (payloadSchema
      ? (body: string) => payloadSchema.parse(JSON.parse(body))
      : undefined);

  if (!effectiveParser) {
    throw new Error(
      "createWebhookRoute requires either payloadParser or payloadSchema",
    );
  }

  const handler = createWebhookHandler({
    ...rest,
    payloadParser: effectiveParser,
    getIdempotencyKey:
      getIdempotencyKey ??
      ((payload) =>
        (payload as unknown as { idempotency_key?: string })?.idempotency_key ??
        null),
    onEvent: options.onEvent ?? (async () => {}),
  });

  return async function route(
    req:
      | Request
      | {
          text(): Promise<string>;
          headers: Headers | Record<string, string | string[]>;
          method?: string;
          cf?: { connectingIp?: string };
          remoteAddress?: string;
          socket?: { remoteAddress?: string };
          url?: string;
        },
  ): Promise<Response> {
    const body = await req.text();
    const source = "headers" in req ? req.headers : undefined;
    const canonicalHeaders = source ? normalizeHeaders(source) : {};
    const requestLike = req as Request;
    const redirectHeaders = convertNormalizedToHeaders(canonicalHeaders);
    const initialResponse = await handler(body, canonicalHeaders, requestLike);
    const { response, hops } = await followRedirectsIfNeeded({
      rawBody: body,
      request:
        requestLike instanceof Request
          ? {
              url: requestLike.url,
              method: requestLike.method,
              headers: requestLike.headers,
            }
          : {
              url: (req as { url?: string }).url,
              method: "method" in req ? req.method : undefined,
              headers: source instanceof Headers ? source : redirectHeaders,
            },
      initialResponse,
      policy: deliveryPolicy,
    });

    const delivery = await evaluateDelivery(response, deliveryPolicy, hops);

    return new Response(
      JSON.stringify({
        status: delivery.status,
        retryable: delivery.retryable,
        ackOnly: delivery.ackOnly,
        redirectHops: delivery.redirectHops,
      }),
      {
        status:
          !delivery.success && delivery.retryable
            ? 503
            : delivery.success
              ? 200
              : delivery.status,
        headers: { "content-type": "application/json" },
      },
    );
  };
}

export interface WebhookRouteDefinition<TSchema extends z.ZodTypeAny> {
  path: string;
  summary?: string;
  tags?: string[];
  schema: TSchema;
  handlerOptions: WebhookHandlerOptions<z.infer<TSchema>>;
  deliveryPolicy?: DeliveryPolicy;
  onSuccess?: (ctx: {
    request: Request;
    payload: z.infer<TSchema>;
    delivery: DeliveryResult;
  }) => void | Promise<void>;
}

export function registerWebhookRoute<TSchema extends z.ZodTypeAny>(
  app: Hono<any, any, any>,
  definition: WebhookRouteDefinition<TSchema>,
) {
  const {
    path,
    summary,
    tags,
    schema,
    handlerOptions,
    deliveryPolicy,
    onSuccess,
  } = definition;

  const handler = createWebhookHandler(handlerOptions);

  if (tags && tags.length > 0) {
    app.use(path, describeRoute({ tags }));
  }

  app.post(
    path,
    summary ? describeRoute({ summary }) : describeRoute({ tags }),
    zValidator("json", schema),
    async (c) => {
      const rawBody = await c.req.raw.clone().text();
      const normalizedHeaders = normalizeHeaders(c.req.raw.headers);
      const initialResponse = await handler(
        rawBody,
        normalizedHeaders,
        c.req.raw,
      );

      const { response, hops } = await followRedirectsIfNeeded({
        rawBody,
        request: {
          url: c.req.raw.url,
          method: c.req.raw.method,
          headers: c.req.raw.headers,
        },
        initialResponse,
        policy: deliveryPolicy,
      });

      const delivery = await evaluateDelivery(response, deliveryPolicy, hops);

      const payload = c.req.valid("json") as z.infer<TSchema>;
      if (delivery.success) {
        await onSuccess?.({ request: c.req.raw, payload, delivery });
      }

      if (!delivery.success && delivery.retryable) {
        return new Response(
          JSON.stringify({
            status: delivery.status,
            retryable: true,
            ackOnly: delivery.ackOnly,
            redirectHops: delivery.redirectHops,
          }),
          {
            status: 503,
            headers: { "content-type": "application/json" },
          },
        );
      }

      return new Response(
        JSON.stringify({
          status: delivery.status,
          retryable: delivery.retryable,
          ackOnly: delivery.ackOnly,
          redirectHops: delivery.redirectHops,
        }),
        {
          status: delivery.success ? 200 : delivery.status,
          headers: { "content-type": "application/json" },
        },
      );
    },
  );
}
