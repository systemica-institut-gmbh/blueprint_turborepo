import { describe, expect, it } from "bun:test";
import mongoose from "mongoose";

import {
  mongoObjectId,
  optionalMongoObjectId,
  paramsMongoId,
  paramsUuid,
} from "../src/zod/mongoose";

describe("mongoose", () => {
  it("accepts 24-hex or native ObjectId and returns native ObjectId", () => {
    const fromHex = mongoObjectId.parse("abcdef1234567890abcdef12");
    expect(fromHex).toBeInstanceOf(mongoose.Types.ObjectId);

    const native = new mongoose.Types.ObjectId();
    const round = mongoObjectId.parse(native);
    expect(round.equals(native)).toBe(true);
  });

  it("optionalMongoObjectId treats blank as undefined", () => {
    expect(optionalMongoObjectId.parse("")).toBeUndefined();
  });

  it("route param schemas work", () => {
    const oid = new mongoose.Types.ObjectId();
    expect(paramsMongoId.parse({ mongoId: oid }).mongoId).toBeInstanceOf(
      mongoose.Types.ObjectId,
    );
    expect(
      paramsUuid.parse({ uuid: "123e4567-e89b-12d3-a456-426614174000" }).uuid,
    ).toContain("-");
  });
});
