import { model, Schema, type InferSchemaType } from "mongoose";

const schema = new Schema(
  {
    roleName: {
      type: String,
      required: true,
    },
    roleType: {
      type: Number,
      required: true,
    },
  },
  { timestamps: true },
);

export type Role = InferSchemaType<typeof schema>;
export const Role = model("Role", schema);
