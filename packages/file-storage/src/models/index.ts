import { model, Schema, type InferSchemaType } from "mongoose";

export enum FileProvider {
  BUNNY = "Bunny",
  LOCAL = "Local",
}

const schema = new Schema(
  {
    uploader: { type: Schema.Types.ObjectId, ref: "User", required: true },
    provider: { type: String, enum: FileProvider, required: true },
    type: { type: String, required: true },
    mimetype: { type: String, required: true },
    size: { type: Number, required: true },
    path: { type: String, required: true },
    filename: { type: String, required: true },
    alt: { type: String },
  },
  { timestamps: true },
);

export type File = InferSchemaType<typeof schema> & {
  _id: Schema.Types.ObjectId;
};
export const File = model<File>("File", schema);
