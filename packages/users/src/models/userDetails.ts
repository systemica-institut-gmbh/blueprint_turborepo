import { model, Schema, type InferSchemaType } from "mongoose";
import { applyEncryption } from "@repo/encryption";

const schema = new Schema(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    firstName: {
      type: String,
    },
    lastName: {
      type: String,
    },
    title: {
      type: String,
    },
    contactNumber: {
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
    dob: {
      type: Date,
      default: null,
    },
    customFields: {
      type: Schema.Types.Mixed,
      default: {},
    },
  },
  { timestamps: true },
);

// Pre-save middleware to trigger cipher generation in User model
schema.pre("save", async function (_next) {
  // const userDetailDoc = this;
  // // If this is a new document or the dob field has changed
  // if (userDetailDoc.isNew || userDetailDoc.isModified("dob")) {
  //   try {
  //     if (userDetailDoc.dob) {
  //       // Get the User model and find the associated user
  //       const User = model("User");
  //       const user = await User.findById(userDetailDoc.user);
  //       if (user && !user.cipher) {
  //         // Generate cipher for the user
  //         await user.generateCipher();
  //       }
  //     }
  //   } catch (error) {
  //     return next(error as Error);
  //   }
  // }
  // next();
});

schema.plugin(applyEncryption, {
  // Do not encrypt reference fields or identifiers
  excludeFields: ["user", "avatar"],
});

export type UserDetails = InferSchemaType<typeof schema>;
export const UserDetails = model("UserDetails", schema);
