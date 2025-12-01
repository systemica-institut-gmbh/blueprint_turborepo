import { model, Schema, type InferSchemaType } from "mongoose";
import { applyEncryption } from "@repo/encryption";

const schema = new Schema(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
      index: true,
    },
    type: {
      type: String,
      enum: ["person", "company"],
      required: true,
      index: true,
    },
    // Person-related fields
    title: {
      type: String,
    },
    firstName: {
      type: String,
      index: true,
    },
    lastName: {
      type: String,
      index: true,
    },
    taxId: {
      type: String,
    },
    dob: {
      type: Date,
      default: null,
    },
    // Company-related fields
    companyName: {
      type: String,
      index: true,
    },
    legalName: {
      type: String,
    },
    vatId: {
      type: String,
    },
    // Shared profile fields
    phone: {
      type: String,
    },
    website: {
      type: String,
    },
    avatar: {
      type: Schema.Types.ObjectId,
      ref: "File",
    },
    address: {
      streetAndHouseNumber: {
        type: String,
      },
      postcode: {
        type: String,
      },
      city: {
        type: String,
      },
      country: {
        type: String,
      },
    },
    customFields: {
      type: Map,
      of: Schema.Types.Mixed,
      default: {},
    },
  },
  { timestamps: true },
);

// Pre-save middleware to sync type from User and trigger cipher generation
schema.pre("save", async function (next) {
  // eslint-disable-next-line @typescript-eslint/no-this-alias
  const userDetailDoc = this;

  try {
    // Get the User model and find the associated user
    const User = model("User");
    const user = await User.findById(userDetailDoc.user);

    if (!user) {
      return next(new Error("Associated user not found"));
    }

    // Sync type from User to UserDetail (denormalized for query performance)
    if (userDetailDoc.isNew || userDetailDoc.isModified("user")) {
      userDetailDoc.type = user.type;
    }

    // If this is a new document or the dob field has changed, trigger cipher generation
    if (
      (userDetailDoc.isNew || userDetailDoc.isModified("dob")) &&
      userDetailDoc.dob &&
      !user.cipher
    ) {
      // Generate cipher for the user
      await user.generateCipher();
    }

    next();
  } catch (error) {
    return next(error as Error);
  }
});

schema.plugin(applyEncryption, {
  // Do not encrypt reference fields or identifiers
  excludeFields: ["user", "avatar"],
});

export type UserDetails = InferSchemaType<typeof schema>;
export const UserDetails = model("UserDetails", schema);
