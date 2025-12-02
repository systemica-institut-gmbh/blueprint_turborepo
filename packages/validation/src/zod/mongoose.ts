import mongoose from "mongoose";
import { z } from "zod";

import { objectIdStr, uuidStr } from "./id";

/**
 * Accepts a 24-hex string or a native ObjectId; returns native Types.ObjectId.
 * Use this on the server where you pass IDs directly to Mongoose queries.
 */
export const mongoObjectId = z
  .union([
    objectIdStr.transform((s) => new mongoose.Types.ObjectId(s)),
    z.instanceof(mongoose.Types.ObjectId),
  ])
  .refine((v) => mongoose.isValidObjectId(v), "Invalid ObjectId");

/** Optional native ObjectId */
export const optionalMongoObjectId = z.preprocess(
  (v) => (v == null || String(v).trim() === "" ? undefined : v),
  mongoObjectId.optional(),
);

/**
 * Route param schemas with explicit names to avoid ambiguity.
 * Prefer these over a generic `id` name in route definitions.
 */
export const paramsMongoId = z.object({ mongoId: mongoObjectId });
export const paramsUuid = z.object({ uuid: uuidStr });
