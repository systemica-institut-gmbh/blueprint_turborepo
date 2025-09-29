import { Schema, model, type InferSchemaType } from "mongoose";

const SurveySchema = new Schema(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    title: {
      type: String,
      required: true,
    },
    clients: {
      type: [Schema.Types.ObjectId],
      ref: "Client",
    },
    pages: {
      type: [Schema.Types.ObjectId],
      ref: "Page",
    },
  },
  { timestamps: true },
);

export type Survey = InferSchemaType<typeof SurveySchema>;
export const Survey = model("Survey", SurveySchema);
