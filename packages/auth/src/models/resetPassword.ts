import { model, Schema, type InferSchemaType } from "mongoose";

const schema = new Schema(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },
    email: {
      type: String,
      required: true,
    },
  },
  { timestamps: true },
);

export type ResetPassword = InferSchemaType<typeof schema>;
export const ResetPassword = model("ResetPassword", schema);
