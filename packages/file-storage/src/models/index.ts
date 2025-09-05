import { model, Schema, type InferSchemaType } from "mongoose";
import { applyEncryption } from "@repo/encryption/mongoose/plugin";

export enum FileProvider {
  BUNNY = "Bunny",
  LOCAL = "Local",
}

const schema = new Schema(
  {
    uploader: { type: Schema.Types.ObjectId, refPath: "uploaderModel", required: true },
    uploaderModel: { type: String, enum: ["User", "Client"], required: true },
    provider: { type: String, enum: FileProvider, required: true },
    type: { type: String, required: true },
    mimetype: { type: String, required: true },
    size: { type: Number, required: true },
    path: { type: String, required: true },
    filename: { type: String, required: true },
    alt: { type: String },
  },
  { timestamps: true },
);

schema.pre("validate", async function (next) {
  const doc = this;
  try {
    if (!doc.uploaderModel && doc.uploader) {
      const id = doc.uploader;
      const User = model("User");
      const Client = model("Client");

      const [userExists, clientExists] = await Promise.all([User.exists({ _id: id }), Client.exists({ _id: id })]);

      if (userExists) {
        doc.uploaderModel = "User";
      } else if (clientExists) {
        doc.uploaderModel = "Client";
      } else {
        throw next(new Error("Invalid uploader: not found in User or Client"));
      }
    }
  } catch (error) {
    return next(error as Error);
  }
});

applyEncryption(schema);

export type File = Omit<InferSchemaType<typeof schema>, "uploaderModel"> & {
  _id: Schema.Types.ObjectId;
  uploaderModel: "User" | "Client";
};
export const File = model<File>("File", schema);
