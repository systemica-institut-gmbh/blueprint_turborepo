import { Readable } from "stream";

export interface ServiceResponse {
  meta?: {
    pagination?: {
      page: number;
      limit: number;
    };
  };
  message?: string;
  status: number;
  [key: string]: any;
  fileStream?: Readable;
}
