import { Schema, model, type InferSchemaType } from "mongoose";

const schema = new Schema(
  {
    firstName: { type: String, required: true, trim: true },
    lastName: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    status: { type: String, enum: ["active", "inactive"], default: "active" },
    details: {
      type: Schema.Types.ObjectId,
      ref: "ClientDetails",
      required: true,
    },
  },
  { timestamps: true }
);

export type Client = InferSchemaType<typeof schema>;
export const Client = model("Client", schema);
