export {
  createMetadata,
  generateMetadataFactory,
  createStaticMetadata,
  createOGImageMetadata,
  createLayoutMetadata,
  createArticleMetadata,
  createProductMetadata,
} from './app-router';

// OG Image generation
export { createOGRoute } from './og-route';

// Middleware
export {
  createSEOMiddleware,
  createGonePathsMiddleware,
  createRedirectMiddleware,
  createTrailingSlashMiddleware,
  createLegacyCleanupMiddleware,
  createBotHandlingMiddleware,
  seoMiddlewareConfig,
} from './middleware';