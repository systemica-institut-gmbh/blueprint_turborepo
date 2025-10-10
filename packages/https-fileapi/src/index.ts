export { createFileApi } from "./api/fileapi";
export type {
  FileApi,
  FileApiOptions,
  FileApiTokenProvider,
  DownloadFileInput,
  ValidateSignatureInput,
  SanitizeValidateMalwareScanInput,
} from "./api/fileapi";
export { warmupFileApi } from "./api/fileapi";
/** @internal - exposed for tests */
export { __resetFileApiForTests__ } from "./api/fileapi";

export {
  DEFAULT_FILEAPI_WEBHOOK_PATH,
  DEFAULT_FILEAPI_WEBHOOK_SUMMARY,
  DEFAULT_FILEAPI_WEBHOOK_TAGS,
  registerFileApiWebhookRouteOnHono,
  type RegisterFileApiWebhookRouteOnHonoOptions,
} from "./routes/fileapi";

export {
  createFileApiWebhookHandler,
  createFileApiWebhookEndpoint,
  registerFileApiWebhookRoute,
  type FileApiWebhookEndpoint,
  type FileApiWebhookHandlerOptions,
  type FileApiWebhookRouteDefinition,
  type CreateWebhookEndpointOptions,
  type FileApiWebhookPayload,
} from "./webhooks/fileapi";
