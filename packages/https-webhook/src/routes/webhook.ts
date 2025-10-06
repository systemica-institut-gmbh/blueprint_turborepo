import type { App } from "@repo/configs/hono/app";
import { describeRoute } from "hono-openapi";
import { zValidator } from "@hono/zod-validator";
import type { z } from "zod";

import {
  createWebhookHandler,
  type WebhookHandlerOptions,
} from "../services/webhook";
import { normalizeHeaders } from "../utils/headers";

export interface WebhookRouteOptions
  extends Omit<WebhookHandlerOptions, "onEvent"> {
  onEvent?: WebhookHandlerOptions["onEvent"];
}

const noopOnEvent: WebhookHandlerOptions["onEvent"] = async () => {};

export function createWebhookRoute(options: WebhookRouteOptions) {
  const handler = createWebhookHandler({
    ...options,
    onEvent: options.onEvent ?? noopOnEvent,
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
        },
  ): Promise<Response> {
    const body = await req.text();
    const source = "headers" in req ? req.headers : undefined;
    const canonicalHeaders = source ? normalizeHeaders(source) : {};
    return handler(body, canonicalHeaders, req as Request);
  };
}

export interface WebhookRouteDefinition<TSchema extends z.ZodTypeAny> {
  path: string;
  summary?: string;
  tags?: string[];
  schema: TSchema;
  handlerOptions: WebhookHandlerOptions;
  onSuccess?: (ctx: {
    request: Request;
    payload: z.infer<TSchema>;
  }) => void | Promise<void>;
}

export function registerWebhookRoute<TSchema extends z.ZodTypeAny>(
  app: App,
  definition: WebhookRouteDefinition<TSchema>,
) {
  const { path, summary, tags, schema, handlerOptions, onSuccess } = definition;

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
      const response = await handler(rawBody, normalizedHeaders, c.req.raw);

      const payload = c.req.valid("json") as z.infer<TSchema>;
      await onSuccess?.({ request: c.req.raw, payload });

      const responseBody = await response.text();
      const honoResponse = new Response(
        responseBody.length ? responseBody : null,
        {
          status: response.status,
          headers: response.headers,
        },
      );

      return c.newResponse(honoResponse.body, honoResponse);
    },
  );
}
