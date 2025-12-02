import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
} from "bun:test";
import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose, { type Document, type Model, Schema, Types } from "mongoose";

import { dataRetentionPlugin } from "../src/plugins/dataRetention";

interface IItem extends Document {
  name: string;
}

type ItemModel = Model<IItem> & {
  softDeleteById: (
    id: mongoose.Types.ObjectId,
    actorId?: string,
  ) => Promise<IItem | null>;
  archiveById: (
    id: mongoose.Types.ObjectId,
    actorId?: string,
  ) => Promise<IItem | null>;
  restoreById: (
    id: mongoose.Types.ObjectId,
    actorId?: string,
  ) => Promise<IItem | null>;
  setExpireAtById: (
    id: mongoose.Types.ObjectId,
    date: Date | null | undefined,
  ) => Promise<IItem | null>;
};

describe("dataRetentionPlugin integration", () => {
  let mongo: MongoMemoryServer;
  let Item: ItemModel;

  beforeAll(async () => {
    mongo = await MongoMemoryServer.create();
    await mongoose.connect(mongo.getUri());

    const schema = new Schema<IItem>({
      name: { type: String, required: true },
    });

    // Provide a fake actor id for stamping
    schema.plugin(dataRetentionPlugin, {
      getActorId: () => "actor-1",
    });

    Item = mongoose.model<IItem>("Item", schema) as ItemModel;
  });

  afterAll(async () => {
    await mongoose.disconnect();
    await mongo.stop();
  });

  beforeEach(async () => {
    await Item.deleteMany({});
  });

  it("adds lifecycle fields and maintains timestamps + revisionVersion on save/update", async () => {
    const created = await Item.create({ name: "a" });
    expect(created.createdAt).toBeInstanceOf(Date);
    expect(created.updatedAt).toBeInstanceOf(Date);
    expect(created.status).toBe("active");
    expect(created.revisionVersion).toBe(0);
    expect(created.createdBy).toBe("actor-1");
    expect(created.updatedBy).toBe("actor-1");

    const beforeVersion = created.revisionVersion;
    created.name = "b";
    const updated = await created.save();
    expect(updated.revisionVersion).toBe(beforeVersion + 1);
    expect(updated.updatedAt.getTime()).toBeGreaterThan(
      created.createdAt.getTime(),
    );

    await Item.updateOne(
      { _id: created._id as Types.ObjectId },
      { $set: { name: "c" } },
    );
    const afterUpdate = await Item.findById(created._id as Types.ObjectId);
    expect(afterUpdate!.revisionVersion).toBeGreaterThan(
      updated.revisionVersion,
    );
    expect(afterUpdate!.updatedBy).toBe("actor-1");
  });

  it("supports instance methods: softDelete, archive, restore, set/clear expireAt", async () => {
    const doc = await Item.create({ name: "x" });
    await doc.softDelete("deleter");
    expect(doc.status).toBe("deleted");
    expect(doc.deletedAt).toBeInstanceOf(Date);
    expect(doc.deletedBy).toBe("deleter");
    expect(doc.isDeleted()).toBe(true);

    await doc.archive("archiver");
    expect(doc.status).toBe("archived");
    expect(doc.archivedAt).toBeInstanceOf(Date);
    expect(doc.archivedBy).toBe("archiver");
    expect(doc.isArchived()).toBe(true);

    await doc.restore("restorer");
    expect(doc.status).toBe("active");
    expect(doc.deletedAt).toBeNull();
    expect(doc.archivedAt).toBeNull();

    const when = new Date(Date.now() + 60_000);
    await doc.setExpireAt(when);
    expect(doc.expireAt?.getTime()).toBeCloseTo(when.getTime(), -2);

    await doc.clearExpireAt();
    expect(doc.expireAt).toBeNull();
  });

  it("supports static helpers: softDeleteById, archiveById, restoreById, setExpireAtById", async () => {
    const doc = await Item.create({ name: "y" });
    const id = doc._id as Types.ObjectId;

    const d1 = await Item.softDeleteById(id, "deleter");
    expect(d1!.status).toBe("deleted");
    expect(d1!.deletedBy).toBe("deleter");

    const a1 = await Item.archiveById(id, "archiver");
    expect(a1!.status).toBe("archived");
    expect(a1!.archivedBy).toBe("archiver");

    const r1 = await Item.restoreById(id, "restorer");
    expect(r1!.status).toBe("active");
    expect(r1!.deletedAt).toBeNull();
    expect(r1!.archivedAt).toBeNull();

    const when = new Date(Date.now() + 10_000);
    const e1 = await Item.setExpireAtById(id, when);
    expect(e1!.expireAt?.getTime()).toBeCloseTo(when.getTime(), -2);
  });

  it("creates indexes for expireAt TTL and status", async () => {
    await Item.syncIndexes();
    const indexes = await mongoose.connection.db!.collection("items").indexes();
    const names = indexes.map((i) => i.name);
    // TTL index name comes from plugin
    expect(names).toContain("ttl_expireAt");
    // status index not named explicitly; verify key presence
    const hasStatusIndex = indexes.some(
      (i) => i.key && Object.prototype.hasOwnProperty.call(i.key, "status"),
    );
    expect(hasStatusIndex).toBe(true);
  });
});
