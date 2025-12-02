declare module "@repo/utils" {
  export function loadConfig(...args: any[]): any;
}

declare module "@repo/auth" {
  export const databaseConfig: any;
  export const updateConfig: (...args: any[]) => any;
  export const setConfig: (...args: any[]) => any;
  export const createToken: (...args: any[]) => Promise<any>;
  export const verifyToken: (...args: any[]) => Promise<any>;
  export function registerAuthRoutes(app: any): void;
  export type DecodedUser = any;
}

declare module "@repo/cookies" {
  export function setConfig(...args: any[]): any;
  export function registerCookieRoutes(app: any): void;
}

declare module "@repo/hono" {
  export function openAPIRouteHandler(...args: any[]): any;
  export type ExtendedSession = any;
}

declare module "@repo/middleware/rateLimiter" {
  export const rateLimiter: any;
  export default rateLimiter;
}

declare module "@repo/mongodb" {
  export function connectToMongoDb(): Promise<any>;
}

declare module "@repo/redis" {
  export function connectToRedis(): any;
}

declare module "@repo/seeders" {
  export function seedInitialDataProcessor(): Promise<any>;
}

declare module "@repo/users" {
  export type DecodedUser = any;
}

declare module "@repo/tasks" {
  export function setupBullBoardMonitoring(...args: any[]): void;
}

declare module "@repo/pdfs" {
  export function renderPdfTemplate(...args: any[]): Promise<string>;
  export function exportPdf(...args: any[]): Promise<string>;
}

