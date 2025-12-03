import {
  type ContentfulStatusCode,
  type ContentlessStatusCode,
} from "hono/utils/http-status";
import { Readable } from "stream";

export interface ServiceResponse {
  meta?: {
    pagination?: {
      page: number;
      limit: number;
    };
  };
  message?: string;
  status: ContentfulStatusCode | ContentlessStatusCode;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  [key: string]: any;
  fileStream?: Readable;
}
