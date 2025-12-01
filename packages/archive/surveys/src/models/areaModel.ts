import { Schema, model, type InferSchemaType } from "mongoose";

const AreaSchema = new Schema(
  {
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

export type Area = InferSchemaType<typeof AreaSchema>;
export const Area = model("Area", AreaSchema);
