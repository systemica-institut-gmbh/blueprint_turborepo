import type { Hono } from "hono";

import {
  DEFAULT_FILEAPI_WEBHOOK_PATH,
  createFileApiWebhookEndpoint,
  type CreateWebhookEndpointOptions,
  type FileApiWebhookEndpoint,
  type FileApiWebhookHandlerOptions,
  type FileApiWebhookRouteDefinition,
} from "../webhooks/fileapi";
import { fileApiWebhookPayloadSchema } from "../schemas/fileapi";

export { DEFAULT_FILEAPI_WEBHOOK_PATH } from "../webhooks/fileapi";

export const DEFAULT_FILEAPI_WEBHOOK_SUMMARY = "FileAPI webhook receiver";
export const DEFAULT_FILEAPI_WEBHOOK_TAGS = ["fileapi", "webhooks"];

export interface RegisterFileApiWebhookRouteOnHonoOptions
  extends Omit<CreateWebhookEndpointOptions, "route"> {
  route?: Omit<FileApiWebhookRouteDefinition, "handlerOptions">;
  path?: string;
  summary?: string;
  tags?: string[];
}

export function registerFileApiWebhookRouteOnHono(
  app: Hono,
  defaults: FileApiWebhookHandlerOptions,
  options: RegisterFileApiWebhookRouteOnHonoOptions = {},
): FileApiWebhookEndpoint {
  const { path, summary, tags, route: routeOverrides, ...rest } = options;

  const mergedRoute: Omit<FileApiWebhookRouteDefinition, "handlerOptions"> = {
    ...routeOverrides,
    path: routeOverrides?.path ?? path ?? DEFAULT_FILEAPI_WEBHOOK_PATH,
    summary:
      routeOverrides?.summary ?? summary ?? DEFAULT_FILEAPI_WEBHOOK_SUMMARY,
    tags: routeOverrides?.tags ?? tags ?? DEFAULT_FILEAPI_WEBHOOK_TAGS,
    schema: routeOverrides?.schema ?? fileApiWebhookPayloadSchema,
  };

  const endpoint = createFileApiWebhookEndpoint(defaults, {
    ...rest,
    route: mergedRoute,
  });

  endpoint.registerRoute(app);
  return endpoint;
}
