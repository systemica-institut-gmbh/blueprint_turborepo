export abstract class BunnyError extends Error {
  constructor(message?: string, options?: ErrorOptions) {
    super(message, options);
    this.name = new.target.name;
  }
}

export class BunnyPermissionDeniedError extends BunnyError {}
export class BunnyNotFoundError extends BunnyError {}
export class BunnyConflictError extends BunnyError {}
export class BunnyPreconditionError extends BunnyError {}
export class BunnyRateLimitedError extends BunnyError {}
export class BunnyTemporaryNetworkError extends BunnyError {}
export class BunnyRequestError extends BunnyError {}

export function isBunnyError(err: unknown): err is BunnyError {
  return err instanceof BunnyError;
}

const statusToError = (status: number, message: string, cause: unknown) => {
  switch (status) {
    case 401:
    case 403:
      return new BunnyPermissionDeniedError(message, { cause });
    case 404:
      return new BunnyNotFoundError(message, { cause });
    case 409:
      return new BunnyConflictError(message, { cause });
    case 412:
    case 428:
      return new BunnyPreconditionError(message, { cause });
    case 429:
      return new BunnyRateLimitedError(message, { cause });
    default:
      if (status >= 500) {
        return new BunnyTemporaryNetworkError(message, { cause });
      }
      return new BunnyRequestError(message, { cause });
  }
};

export function mapBunnyError(err: unknown): BunnyError {
  if (isBunnyError(err)) {
    return err;
  }

  if (!err) {
    return new BunnyTemporaryNetworkError("Unknown error");
  }

  const status = (err as { status?: number })?.status;
  const responseStatus = (err as { response?: { status?: number } })?.response
    ?.status;
  const resolvedStatus = status ?? responseStatus;
  const message =
    (err as { message?: string })?.message ?? "Bunny request failed";

  if (resolvedStatus == null) {
    return new BunnyTemporaryNetworkError(message, { cause: err });
  }

  return statusToError(resolvedStatus, message, err);
}
