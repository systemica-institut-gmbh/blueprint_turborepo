import { model, Schema, type InferSchemaType } from "mongoose";
import { applyEncryption, type Envelope } from "@repo/encryption";
import type { SchemaDefinitionProperty } from "mongoose";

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
    cdnUrl: {
      type: String,
      required: true,
      unique: true,
      lookup: true,
    } satisfies SchemaDefinitionProperty<string>,
    isEncrypted: { type: Boolean, required: true },
    envelope: {
      type: Schema.Types.Mixed,
      required: false,
      secret: false,
    } satisfies SchemaDefinitionProperty<Envelope | null>,
    metadata: {
      type: Schema.Types.Mixed,
      required: false,
      default: undefined,
      secret: false,
    } satisfies SchemaDefinitionProperty<Record<string, unknown> | undefined>,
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
