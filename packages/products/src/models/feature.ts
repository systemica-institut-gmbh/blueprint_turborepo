import { Schema } from "mongoose";

export const feature = new Schema({
  name: { type: String, required: true },
  subFeatures: { type: [String], default: [] },
});
