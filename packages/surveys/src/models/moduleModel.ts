import { Schema, model, type InferSchemaType } from "mongoose";

const ModuleSchema = new Schema(
  {
    items: [
      {
        type: Schema.Types.ObjectId,
        ref: "Item",
      },
    ],
  },
  { timestamps: true },
);

export type Module = InferSchemaType<typeof ModuleSchema>;
export const Module = model("Module", ModuleSchema);
