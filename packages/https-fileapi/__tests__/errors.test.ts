import { describe, expect, it } from "bun:test";

import {
  FileApiAuthError,
  FileApiConflictError,
  FileApiNetworkError,
  FileApiNotFoundError,
  FileApiRateLimitedError,
  FileApiRequestError,
  FileApiServerError,
  FileApiValidationError,
  mapFileApiError,
} from "../src/errors/fileapi";

const withStatus = (status: number, message = "error") =>
  Object.assign(new Error(message), { status });

describe("mapFileApiError", () => {
  it("returns existing FileApiError unchanged", () => {
    const existing = new FileApiNotFoundError("missing");
    expect(mapFileApiError(existing)).toBe(existing);
  });

  it("maps authentication errors", () => {
    expect(mapFileApiError(withStatus(401))).toBeInstanceOf(FileApiAuthError);
    expect(mapFileApiError(withStatus(403))).toBeInstanceOf(FileApiAuthError);
  });

  it("maps not found and conflict errors", () => {
    expect(mapFileApiError(withStatus(404))).toBeInstanceOf(
      FileApiNotFoundError,
    );
    expect(mapFileApiError(withStatus(409))).toBeInstanceOf(
      FileApiConflictError,
    );
  });

  it("maps validation errors", () => {
    expect(mapFileApiError(withStatus(400))).toBeInstanceOf(
      FileApiValidationError,
    );
    expect(mapFileApiError(withStatus(422))).toBeInstanceOf(
      FileApiValidationError,
    );
  });

  it("maps rate limited status", () => {
    expect(mapFileApiError(withStatus(429))).toBeInstanceOf(
      FileApiRateLimitedError,
    );
  });

  it("maps server errors", () => {
    expect(mapFileApiError(withStatus(502))).toBeInstanceOf(FileApiServerError);
    expect(mapFileApiError(withStatus(599))).toBeInstanceOf(FileApiServerError);
  });

  it("maps other statuses to request error", () => {
    expect(mapFileApiError(withStatus(418))).toBeInstanceOf(
      FileApiRequestError,
    );
  });

  it("treats missing status as network error", () => {
    expect(mapFileApiError(new Error("network"))).toBeInstanceOf(
      FileApiNetworkError,
    );
    expect(mapFileApiError(null)).toBeInstanceOf(FileApiNetworkError);
  });

  it("uses nested response status when available", () => {
    const err = Object.assign(new Error("wrapped"), {
      response: { status: 404 },
    });

    expect(mapFileApiError(err)).toBeInstanceOf(FileApiNotFoundError);
  });
});
