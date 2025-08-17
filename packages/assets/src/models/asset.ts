import { model, Schema, type InferSchemaType } from "mongoose";

export enum AssetProvider {
  BUNNY = "Bunny",
  LOCAL = "Local",
}

const schema = new Schema(
  {
    uploader: { type: Schema.Types.ObjectId, ref: "User", required: true },
    provider: { type: String, enum: AssetProvider, required: true },
    type: { type: String, required: true },
    mimetype: { type: String, required: true },
    size: { type: Number, required: true },
    path: { type: String, required: true },
    filename: { type: String, required: true },
    alt: { type: String },
  },
  { timestamps: true }
);

export type Asset = InferSchemaType<typeof schema> & {
  _id: Schema.Types.ObjectId;
};
export const Asset = model<Asset>("Asset", schema);
