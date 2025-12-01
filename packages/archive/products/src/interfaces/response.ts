import { Readable } from "stream";
import {
  type ContentfulStatusCode,
  type ContentlessStatusCode,
} from "hono/utils/http-status";

export interface ServiceResponse {
  meta?: {
    pagination?: {
      page: number;
      limit: number;
    };
    warnings?: string[];
  };
  message?: string;
  status: ContentfulStatusCode | ContentlessStatusCode;
  [key: string]: any;
  fileStream?: Readable;
}

