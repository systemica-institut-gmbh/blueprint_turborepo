import { describe, it, expect } from "bun:test";
import {
  BunnyConflictError,
  BunnyNotFoundError,
  BunnyPermissionDeniedError,
  BunnyPreconditionError,
  BunnyRateLimitedError,
  BunnyRequestError,
  BunnyTemporaryNetworkError,
  mapBunnyError,
} from "../src/errors/bunny";

const withStatus = (status: number, message = "error") =>
  Object.assign(new Error(message), { status });

describe("mapBunnyError", () => {
  it("maps permission denied statuses", () => {
    expect(mapBunnyError(withStatus(401))).toBeInstanceOf(
      BunnyPermissionDeniedError,
    );
    expect(mapBunnyError(withStatus(403))).toBeInstanceOf(
      BunnyPermissionDeniedError,
    );
  });

  it("maps not found status", () => {
    expect(mapBunnyError(withStatus(404))).toBeInstanceOf(BunnyNotFoundError);
  });

  it("maps conflict status", () => {
    expect(mapBunnyError(withStatus(409))).toBeInstanceOf(BunnyConflictError);
  });

  it("maps precondition statuses", () => {
    expect(mapBunnyError(withStatus(412))).toBeInstanceOf(
      BunnyPreconditionError,
    );
    expect(mapBunnyError(withStatus(428))).toBeInstanceOf(
      BunnyPreconditionError,
    );
  });

  it("maps rate limit status", () => {
    expect(mapBunnyError(withStatus(429))).toBeInstanceOf(
      BunnyRateLimitedError,
    );
  });

  it("maps server errors to temporary network error", () => {
    expect(mapBunnyError(withStatus(500))).toBeInstanceOf(
      BunnyTemporaryNetworkError,
    );
    expect(mapBunnyError(withStatus(599))).toBeInstanceOf(
      BunnyTemporaryNetworkError,
    );
  });

  it("maps client errors to BunnyRequestError", () => {
    expect(mapBunnyError(withStatus(400))).toBeInstanceOf(BunnyRequestError);
    expect(mapBunnyError(withStatus(499))).toBeInstanceOf(BunnyRequestError);
  });

  it("returns existing BunnyError instances unchanged", () => {
    const existing = new BunnyNotFoundError("cached");
    expect(mapBunnyError(existing)).toBe(existing);
  });

  it("treats errors without status as temporary network failures", () => {
    expect(mapBunnyError(new Error("network"))).toBeInstanceOf(
      BunnyTemporaryNetworkError,
    );
    expect(mapBunnyError(null)).toBeInstanceOf(BunnyTemporaryNetworkError);
  });

  it("uses response.status when available", () => {
    const err = Object.assign(new Error("wrapped"), {
      response: { status: 404 },
    });
    expect(mapBunnyError(err)).toBeInstanceOf(BunnyNotFoundError);
  });
});
