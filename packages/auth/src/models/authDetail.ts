import { model, Schema, type InferSchemaType } from "mongoose";

// import { applyEncryption } from "@rrfo/encryption";

export enum AuthMethod {
  PASSWORD = "password",
  TOTP = "totp",
  PASSKEYS = "passkeys",
  GOOGLE = "google",
  APPLE = "apple",
}

const schema = new Schema(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
      sparse: true,
    },
    tfaEnabled: {
      type: Boolean,
      default: false,
    },
    authMethods: {
      type: [String],
      enum: AuthMethod,
      default: [],
    },
    password: {
      type: Schema.Types.ObjectId,
      ref: "Password",
    },
    passkeys: [
      {
        type: Schema.Types.ObjectId,
        ref: "Passkey",
      },
    ],
    passkeyChallenge: {
      type: String,
    },
    totp: {
      type: Schema.Types.ObjectId,
      ref: "Totp",
    },
    recoveryCodes: {
      type: String,
      required: true,
      personal: true,
    },
    requiresAdminInteraction: {
      type: Boolean,
      default: false,
    },
    authDetailsUpdatedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

// authDetailSchema.plugin(applyEncryption);

schema.pre("save", function (next) {
  this.authDetailsUpdatedAt = new Date();
  next();
});

export type AuthDetail = InferSchemaType<typeof schema>;
export const AuthDetail = model("authDetail", schema);
