/**
 * Type shim for @repo/redis
 *
 * This file ensures TypeScript can resolve types during tsup's DTS generation,
 * which cannot resolve workspace packages at build time.
 *
 * IMPORTANT: This must exactly match the exports from @repo/redis/src/index.ts
 * If @repo/redis exports change, this file must be updated accordingly.
 *
 * Source of truth: packages/redis/src/index.ts
 */
declare module "@repo/redis" {
  import type { default as IORedis } from "ioredis";

  export function connectToRedis(
    afterConnectCallback?: () => void,
  ): IORedis;
  export function pingRedis(client: IORedis): Promise<boolean>;
  export type { IORedis };
}
