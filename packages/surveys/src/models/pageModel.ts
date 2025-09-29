import { Schema, model, type InferSchemaType } from "mongoose";

const PageSchema = new Schema(
  {
    areas: [
      {
        type: Schema.Types.ObjectId,
        ref: "Area",
      },
    ],
    modules: [
      {
        type: Schema.Types.ObjectId,
        ref: "Module",
      },
    ],
    items: [
      {
        type: Schema.Types.ObjectId,
        ref: "Item",
      },
    ],
  },
  { timestamps: true },
);

export type Page = InferSchemaType<typeof PageSchema>;
export const Page = model("Page", PageSchema);
