import { model, Schema, type InferSchemaType } from "mongoose";
import { applyEncryption } from "@repo/encryption";

export enum FileProvider {
  BUNNY = "Bunny",
}

const schema = new Schema(
  {
    uploader: {
      type: Schema.Types.ObjectId,
      refPath: "uploaderModel",
      required: false,
    },
    uploaderModel: { type: String, enum: ["User", "Client"], required: false },
    provider: { type: String, enum: FileProvider, required: true },
    type: { type: String, required: true },
    mimetype: { type: String, required: true },
    size: { type: Number, required: true },
    path: { type: String, required: true, unique: true },
    filename: { type: String, required: true },
    cdnUrl: { type: String, required: true, unique: true, lookup: true } as unknown,
    isEncrypted: { type: Boolean, required: true },
    envelope: {
      type: Schema.Types.Mixed,
      required: false,
      secret: false,
    } as unknown,
    metadata: {
      type: Schema.Types.Mixed,
      required: false,
      default: undefined,
      secret: false,
    } as unknown,
  },
  { timestamps: true },
);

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
    "cdnUrl",
    "isEncrypted",
    "envelope",
    "metadata",
  ],
});

export type File = InferSchemaType<typeof schema> & {
  _id: Schema.Types.ObjectId;
};
export const File = model<File>("File", schema);
