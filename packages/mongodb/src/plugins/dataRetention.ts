import type {
  Document,
  Model,
  Query,
  Schema,
  Types,
  UpdateQuery,
} from "mongoose";

import type {
  DataRetentionDocumentMethods,
  DataRetentionFields,
  DataRetentionModelStatics,
  DataRetentionPluginOptions,
  DataRetentionStatus,
} from "../interfaces/dataRetention";

/**
 * Mongoose plugin implementing standard Data Retention policy fields and helpers.
 *
 * Fields added (unless already defined by the schema):
 * - createdAt, createdBy, updatedAt, updatedBy
 * - archivedAt, archivedBy, deletedAt, deletedBy
 * - expireAt (TTL date; when set, MongoDB TTL monitor deletes the document)
 * - status: "active" | "archived" | "deleted"
 * - revisionVersion: number (increments on each update)
 */
export function dataRetentionPlugin(
  schema: Schema,
  options?: DataRetentionPluginOptions,
): void {
  const addIfMissing = (path: string, def: unknown) => {
    if (!schema.path(path)) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any -- Mongoose schema.add accepts flexible object shapes
      schema.add({ [path]: def } as any);
    }
  };

  // Core fields
  addIfMissing("createdAt", { type: Date, default: Date.now, immutable: true });
  addIfMissing("createdBy", { type: String, default: undefined });
  addIfMissing("updatedAt", { type: Date, default: Date.now });
  addIfMissing("updatedBy", { type: String, default: undefined });

  addIfMissing("archivedAt", { type: Date, default: null });
  addIfMissing("archivedBy", { type: String, default: null });
  addIfMissing("deletedAt", { type: Date, default: null });
  addIfMissing("deletedBy", { type: String, default: null });

  addIfMissing("expireAt", { type: Date, default: null });

  addIfMissing("status", {
    type: String,
    enum: ["active", "archived", "deleted"],
    default: "active",
    index: true,
  });
  addIfMissing("revisionVersion", { type: Number, default: 0 });

  // TTL index: when expireAt is set to a Date, MongoDB TTL monitor will delete the document
  // If expireAt is null/undefined/not present, the document is kept forever
  schema.index(
    { expireAt: 1 },
    { expireAfterSeconds: 0, name: "ttl_expireAt" },
  );

  const getActorId = () => options?.getActorId?.();

  type RetentionDoc = Document &
    DataRetentionFields &
    DataRetentionDocumentMethods;

  // Keep updatedAt and revisionVersion accurate on saves
  schema.pre("save", function (this: RetentionDoc & { isNew: boolean }, next) {
    const now = new Date();

    if (!this.createdAt) this.createdAt = now;
    this.updatedAt = now;

    if (this.isNew) {
      this.revisionVersion = 0;
      if (!this.status) this.status = "active" as DataRetentionStatus;
      const actorId = getActorId();
      if (actorId && this.createdBy == null) this.createdBy = actorId;
      if (actorId) this.updatedBy = actorId;
    } else {
      this.revisionVersion = (Number(this.revisionVersion) || 0) + 1;
      const actorId = getActorId();
      if (actorId) this.updatedBy = actorId;
    }
    next();
  });

  // Keep updatedAt/updatedBy and revisionVersion accurate on update queries
  const updateHooks = ["updateOne", "updateMany", "findOneAndUpdate"] as const;
  for (const hook of updateHooks) {
    schema.pre(hook, function (this: Query<unknown, unknown>, next) {
      const actorId = getActorId();
      const now = new Date();
      const currentUpdate =
        (this.getUpdate() as
          | UpdateQuery<unknown>
          | Record<string, unknown>
          | null) ?? {};

      const currentSet: Record<string, unknown> =
        (currentUpdate as { $set?: Record<string, unknown> }).$set ?? {};
      const currentInc: Record<string, number> =
        (currentUpdate as { $inc?: Record<string, number> }).$inc ?? {};

      const $set: Record<string, unknown> = {
        ...currentSet,
        updatedAt: now,
        ...(actorId ? { updatedBy: actorId } : {}),
      };
      const $inc: Record<string, number> = {
        ...currentInc,
        revisionVersion: 1,
      };

      this.setUpdate({
        ...(currentUpdate as Record<string, unknown>),
        $set,
        $inc,
      });
      next();
    });
  }

  // Instance methods
  const methods = {
    async softDelete(this: RetentionDoc, actorId?: string) {
      const now = new Date();
      this.deletedAt = now;
      if (actorId) this.deletedBy = actorId;
      this.status = "deleted" as DataRetentionStatus;
      return this.save();
    },
    async archive(this: RetentionDoc, actorId?: string) {
      const now = new Date();
      this.archivedAt = now;
      if (actorId) this.archivedBy = actorId;
      this.status = "archived" as DataRetentionStatus;
      return this.save();
    },
    async restore(this: RetentionDoc, actorId?: string) {
      this.archivedAt = null;
      this.archivedBy = null;
      this.deletedAt = null;
      this.deletedBy = null;
      this.status = "active" as DataRetentionStatus;
      if (actorId) this.updatedBy = actorId;
      return this.save();
    },
    async setExpireAt(this: RetentionDoc, date: Date | null | undefined) {
      this.expireAt = date ?? null;
      return this.save();
    },
    async clearExpireAt(this: RetentionDoc) {
      this.expireAt = null;
      return this.save();
    },
    isDeleted(this: RetentionDoc) {
      const status: DataRetentionStatus | undefined = this.status;
      return status === "deleted" || Boolean(this.deletedAt);
    },
    isArchived(this: RetentionDoc) {
      const status: DataRetentionStatus | undefined = this.status;
      return status === "archived" || Boolean(this.archivedAt);
    },
  } satisfies DataRetentionDocumentMethods;

  Object.assign(schema.methods, methods);

  // Static helpers
  const statics: Partial<DataRetentionModelStatics<RetentionDoc>> = {
    async softDeleteById(
      this: Model<RetentionDoc>,
      id: unknown,
      actorId?: string,
    ) {
      const now = new Date();
      return this.findByIdAndUpdate(
        id as string | Types.ObjectId,
        { $set: { deletedAt: now, deletedBy: actorId, status: "deleted" } },
        { new: true },
      );
    },
    async archiveById(
      this: Model<RetentionDoc>,
      id: unknown,
      actorId?: string,
    ) {
      const now = new Date();
      return this.findByIdAndUpdate(
        id as string | Types.ObjectId,
        { $set: { archivedAt: now, archivedBy: actorId, status: "archived" } },
        { new: true },
      );
    },
    async restoreById(
      this: Model<RetentionDoc>,
      id: unknown,
      actorId?: string,
    ) {
      return this.findByIdAndUpdate(
        id as string | Types.ObjectId,
        {
          $set: {
            archivedAt: null,
            archivedBy: null,
            deletedAt: null,
            deletedBy: null,
            status: "active",
            updatedBy: actorId,
          },
        },
        { new: true },
      );
    },
    async setExpireAtById(
      this: Model<RetentionDoc>,
      id: unknown,
      date: Date | null | undefined,
    ) {
      return this.findByIdAndUpdate(
        id as string | Types.ObjectId,
        { $set: { expireAt: date ?? null } },
        { new: true },
      );
    },
  };

  Object.assign(
    schema.statics as unknown as Record<string, unknown>,
    statics as Record<string, unknown>,
  );
}

export type { DataRetentionFields, DataRetentionStatus };
