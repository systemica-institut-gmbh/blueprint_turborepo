import { Readable } from "stream";
import { type ContentfulStatusCode } from "hono/utils/http-status";

export interface ServiceResponse {
  meta?: {
    pagination?: {
      page: number;
      limit: number;
    };
  };
  message?: string;
  status: ContentfulStatusCode;
  [key: string]: any;
  fileStream?: Readable;
}
