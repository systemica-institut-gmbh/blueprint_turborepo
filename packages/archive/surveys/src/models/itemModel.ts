import { Schema, model, type InferSchemaType } from "mongoose";

const ItemSchema = new Schema(
  {
    title: {
      type: String,
      required: true,
    },
    subtitle: {
      type: String,
    },
    type: {
      type: String,
      required: true,
    },
    isMandatory: {
      type: Boolean,
      required: true,
    },
    options: {
      type: [
        {
          label: String,
          value: String,
        },
      ],
    },
  },
  { timestamps: true },
);

export type Item = InferSchemaType<typeof ItemSchema>;
export const Item = model("Item", ItemSchema);
