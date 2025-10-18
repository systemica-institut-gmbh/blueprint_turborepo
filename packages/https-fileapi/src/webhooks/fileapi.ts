import {
  createWebhookHandler,
  registerWebhookRoute,
  type WebhookHandlerOptions,
  type WebhookRouteDefinition,
} from "@repo/https-webhook";
import {
  fileApiWebhookPayloadSchema,
  getFileApiWebhookIdempotencyKey,
  parseFileApiWebhookPayload,
  type FileApiWebhookPayload,
} from "../schemas/fileapi";

export const DEFAULT_FILEAPI_WEBHOOK_PATH = "/api/fileapi/webhook";

const DEFAULT_TRUSTED_HEADERS = [
  "cf-connecting-ip",
  "x-real-ip",
  "x-forwarded-for",
];

export type FileApiWebhookHandlerOptions = Omit<
  WebhookHandlerOptions<FileApiWebhookPayload>,
  | "allowedMethods"
  | "trustedForwardedHeaders"
  | "denyPrivateNetworks"
  | "payloadParser"
  | "getIdempotencyKey"
  | "signatureHeader"
  | "timestampHeader"
> & {
  allowedMethods?: Array<"POST" | "PUT">;
  trustedForwardedHeaders?: string[];
  denyPrivateNetworks?: boolean;
  signatureHeader?: string;
  timestampHeader?: string;
};

function withDefaults(
  options: FileApiWebhookHandlerOptions,
): WebhookHandlerOptions<FileApiWebhookPayload> {
  const {
    allowedMethods = ["POST"],
    trustedForwardedHeaders = DEFAULT_TRUSTED_HEADERS,
    denyPrivateNetworks = true,
    signatureHeader = "x-fileapi-signature",
    timestampHeader = "x-fileapi-timestamp",
    ...rest
  } = options;

  return {
    ...rest,
    payloadParser: parseFileApiWebhookPayload,
    getIdempotencyKey: getFileApiWebhookIdempotencyKey,
    signatureHeader,
    timestampHeader,
    allowedMethods,
    trustedForwardedHeaders,
    denyPrivateNetworks,
  } satisfies WebhookHandlerOptions<FileApiWebhookPayload>;
}

function ensureSecret(
  options: FileApiWebhookHandlerOptions | undefined,
  fallback?: FileApiWebhookHandlerOptions,
): FileApiWebhookHandlerOptions {
  const candidate = options ?? fallback;
  if (!candidate || !candidate.secret || candidate.secret.trim().length === 0) {
    throw new Error("FileAPI webhook secret is required");
  }
  return candidate;
}

export function createFileApiWebhookHandler(
  options: FileApiWebhookHandlerOptions,
) {
  return createWebhookHandler(withDefaults(options));
}

export type FileApiWebhookRouteDefinition = Omit<
  WebhookRouteDefinition<typeof fileApiWebhookPayloadSchema>,
  "handlerOptions"
> & {
  handlerOptions?: FileApiWebhookHandlerOptions;
};

type WebhookApp = Parameters<typeof registerWebhookRoute>[0];

export function registerFileApiWebhookRoute(
  app: WebhookApp,
  definition: FileApiWebhookRouteDefinition,
  defaults?: FileApiWebhookHandlerOptions,
) {
  const { handlerOptions, ...rest } = definition;
  const resolvedHandler = withDefaults(ensureSecret(handlerOptions, defaults));

  if (!rest.path || rest.path.trim().length === 0) {
    throw new Error("FileAPI webhook route path is required");
  }

  registerWebhookRoute(app as any, {
    ...rest,
    schema: fileApiWebhookPayloadSchema,
    handlerOptions: resolvedHandler,
  });
}

export interface FileApiWebhookEndpoint {
  handler: ReturnType<typeof createFileApiWebhookHandler>;
  registerRoute(
    app: unknown,
    definition?: Omit<FileApiWebhookRouteDefinition, "handlerOptions">,
  ): void;
}

export interface CreateWebhookEndpointOptions {
  handler?: FileApiWebhookHandlerOptions;
  deliveryPolicy?: FileApiWebhookRouteDefinition["deliveryPolicy"];
  route?: Omit<FileApiWebhookRouteDefinition, "handlerOptions">;
}

export function createFileApiWebhookEndpoint(
  defaults: FileApiWebhookHandlerOptions,
  options?: CreateWebhookEndpointOptions,
): FileApiWebhookEndpoint {
  const baseHandlerOptions = ensureSecret(options?.handler, defaults);
  const handler = createFileApiWebhookHandler(baseHandlerOptions);

  return {
    handler,
    registerRoute(app: WebhookApp, definition) {
      const mergedDefinition: FileApiWebhookRouteDefinition = {
        handlerOptions: baseHandlerOptions,
        path:
          definition?.path ??
          options?.route?.path ??
          DEFAULT_FILEAPI_WEBHOOK_PATH,
        summary: definition?.summary ?? options?.route?.summary,
        tags: definition?.tags ?? options?.route?.tags,
        schema:
          definition?.schema ??
          options?.route?.schema ??
          fileApiWebhookPayloadSchema,
        deliveryPolicy:
          definition?.deliveryPolicy ?? options?.route?.deliveryPolicy,
        onSuccess: definition?.onSuccess ?? options?.route?.onSuccess,
      };
      if (!mergedDefinition.path || mergedDefinition.path.trim().length === 0) {
        throw new Error("FileAPI webhook route path is required");
      }
      if (options?.deliveryPolicy && !mergedDefinition.deliveryPolicy) {
        mergedDefinition.deliveryPolicy = options.deliveryPolicy;
      }
      registerFileApiWebhookRoute(app, mergedDefinition, baseHandlerOptions);
    },
  } satisfies FileApiWebhookEndpoint;
}

export type { FileApiWebhookPayload };
