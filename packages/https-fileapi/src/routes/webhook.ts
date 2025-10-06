import type { App } from "@repo/configs/hono/app";
import {
  createWebhookHandler,
  registerWebhookRoute,
  type WebhookHandlerOptions,
  type WebhookRouteDefinition,
  fileApiWebhookPayloadSchema,
  type FileApiWebhookPayload,
} from "@repo/https-webhook";

const DEFAULT_TRUSTED_HEADERS = [
  "cf-connecting-ip",
  "x-real-ip",
  "x-forwarded-for",
];

export type FileApiWebhookHandlerOptions = Omit<
  WebhookHandlerOptions,
  "allowedMethods" | "trustedForwardedHeaders" | "denyPrivateNetworks"
> & {
  allowedMethods?: Array<"POST" | "PUT">;
  trustedForwardedHeaders?: string[];
  denyPrivateNetworks?: boolean;
};

function withDefaults(
  options: FileApiWebhookHandlerOptions,
): WebhookHandlerOptions {
  const {
    allowedMethods = ["POST"],
    trustedForwardedHeaders = DEFAULT_TRUSTED_HEADERS,
    denyPrivateNetworks = true,
    ...rest
  } = options;

  return {
    ...rest,
    allowedMethods,
    trustedForwardedHeaders,
    denyPrivateNetworks,
  } satisfies WebhookHandlerOptions;
}

export function createFileApiWebhookHandler(
  options: FileApiWebhookHandlerOptions,
) {
  return createWebhookHandler(withDefaults(options));
}

type BaseDefinition = WebhookRouteDefinition<
  typeof fileApiWebhookPayloadSchema
>;

export type FileApiWebhookRouteDefinition = Omit<
  BaseDefinition,
  "schema" | "handlerOptions"
> & {
  handlerOptions: FileApiWebhookHandlerOptions;
};

export function registerFileApiWebhookRoute(
  app: App,
  definition: FileApiWebhookRouteDefinition,
) {
  const { handlerOptions, ...rest } = definition;

  registerWebhookRoute(app, {
    ...rest,
    schema: fileApiWebhookPayloadSchema,
    handlerOptions: withDefaults(handlerOptions),
  });
}

export type { FileApiWebhookPayload };
