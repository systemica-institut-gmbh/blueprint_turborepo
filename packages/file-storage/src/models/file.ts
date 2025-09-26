import { model, Schema, type InferSchemaType } from "mongoose";
import { applyEncryption } from "@repo/encryption";

export enum FileProvider {
  BUNNY = "Bunny",
  LOCAL = "Local",
}

const schema = new Schema(
  {
    uploader: {
      type: Schema.Types.ObjectId,
      refPath: "uploaderModel",
      required: true,
    },
    uploaderModel: { type: String, enum: ["User", "Client"], required: true },
    provider: { type: String, enum: FileProvider, required: true },
    type: { type: String, required: true },
    mimetype: { type: String, required: true },
    size: { type: Number, required: true },
    path: { type: String, required: true },
    filename: { type: String, required: true },
    alt: { type: String },
    cdnUrl: { type: String, required: true, lookup: true } as unknown,
    isEncrypted: { type: Boolean, required: true },
    // Store envelope only when encrypted; mark as secret:false so plugin does not re-encrypt metadata
    envelope: {
      type: Schema.Types.Mixed,
      required: false,
      secret: false,
    } as unknown,
  },
  { timestamps: true },
);

schema.pre("validate", async function (next) {
  const doc = this as unknown as {
    uploader?: unknown;
    uploaderModel?: "User" | "Client";
  };
  try {
    if (!doc.uploaderModel && doc.uploader) {
      const id = doc.uploader;
      const User = model("User");
      const Client = model("Client");

      const [userExists, clientExists] = await Promise.all([
        User.exists({ _id: id }),
        Client.exists({ _id: id }),
      ]);

      if (userExists) {
        doc.uploaderModel = "User";
      } else if (clientExists) {
        doc.uploaderModel = "Client";
      } else {
        throw next(new Error("Invalid uploader: not found in User or Client"));
      }
    }
  } catch (error) {
    return next(error as Error);
  }
});

applyEncryption(schema, {
  excludeFields: [
    "uploader",
    "uploaderModel",
    "provider",
    "type",
    "mimetype",
    "size",
    "path",
    "filename",
    "alt",
    "cdnUrl",
    "isEncrypted",
    "envelope",
  ],
});

export type File = Omit<InferSchemaType<typeof schema>, "uploaderModel"> & {
  _id: Schema.Types.ObjectId;
  uploaderModel: "User" | "Client";
};
export const File = model<File>("File", schema);
