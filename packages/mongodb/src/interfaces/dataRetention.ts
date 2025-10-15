import type { Document, Model } from "mongoose";

export type DataRetentionStatus = "active" | "archived" | "deleted";

export interface DataRetentionFields {
  createdAt: Date;
  createdBy?: string | null;
  updatedAt: Date;
  updatedBy?: string | null;
  archivedAt?: Date | null;
  archivedBy?: string | null;
  deletedAt?: Date | null;
  deletedBy?: string | null;
  /**
   * When set, MongoDB TTL monitor will delete the document at this date.
   * If not set, the document is kept forever.
   */
  expireAt?: Date | null;
  /** Lifecycle status */
  status: DataRetentionStatus;
  /** Monotonic document revision version. Increments on each update. */
  revisionVersion: number;
}

export interface DataRetentionPluginOptions {
  /**
   * Provide the actor id to stamp createdBy/updatedBy/archivedBy/deletedBy.
   * If omitted or returns undefined, the corresponding *By fields are left unset.
   */
  getActorId?: () => string | undefined;
}

export interface DataRetentionDocumentMethods {
  softDelete: (actorId?: string) => Promise<this>;
  archive: (actorId?: string) => Promise<this>;
  restore: (actorId?: string) => Promise<this>;
  setExpireAt: (date: Date | null | undefined) => Promise<this>;
  clearExpireAt: () => Promise<this>;
  isDeleted: () => boolean;
  isArchived: () => boolean;
}

export type WithDataRetention<TDoc extends Document> = TDoc &
  DataRetentionFields &
  DataRetentionDocumentMethods;

export interface DataRetentionModelStatics<TDoc extends Document>
  extends Model<TDoc> {
  softDeleteById: (id: unknown, actorId?: string) => Promise<unknown>;
  archiveById: (id: unknown, actorId?: string) => Promise<unknown>;
  restoreById: (id: unknown, actorId?: string) => Promise<unknown>;
  setExpireAtById: (
    id: unknown,
    date: Date | null | undefined,
  ) => Promise<unknown>;
}
