export abstract class FileApiError extends Error {
  constructor(message?: string, options?: ErrorOptions) {
    super(message, options);
    this.name = new.target.name;
  }
}

export class FileApiAuthError extends FileApiError {}
export class FileApiNotFoundError extends FileApiError {}
export class FileApiConflictError extends FileApiError {}
export class FileApiValidationError extends FileApiError {}
export class FileApiRateLimitedError extends FileApiError {}
export class FileApiServerError extends FileApiError {}
export class FileApiRequestError extends FileApiError {}
export class FileApiNetworkError extends FileApiError {}

export function isFileApiError(err: unknown): err is FileApiError {
  return err instanceof FileApiError;
}

const statusToError = (status: number, message: string, cause: unknown) => {
  switch (status) {
    case 401:
    case 403:
      return new FileApiAuthError(message, { cause });
    case 404:
      return new FileApiNotFoundError(message, { cause });
    case 409:
      return new FileApiConflictError(message, { cause });
    case 400:
    case 422:
      return new FileApiValidationError(message, { cause });
    case 429:
      return new FileApiRateLimitedError(message, { cause });
    default:
      if (status >= 500) {
        return new FileApiServerError(message, { cause });
      }
      return new FileApiRequestError(message, { cause });
  }
};

export function mapFileApiError(err: unknown): FileApiError {
  if (isFileApiError(err)) {
    return err;
  }

  if (!err) {
    return new FileApiNetworkError("Unknown error");
  }

  const status = (err as { status?: number })?.status;
  const responseStatus = (err as { response?: { status?: number } })?.response
    ?.status;
  const resolvedStatus = status ?? responseStatus;
  const message =
    (err as { message?: string })?.message ?? "File API request failed";

  if (resolvedStatus == null) {
    return new FileApiNetworkError(message, { cause: err });
  }

  return statusToError(resolvedStatus, message, err);
}
