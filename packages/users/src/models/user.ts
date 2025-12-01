/* eslint-disable @typescript-eslint/no-explicit-any */
// oxlint-disable no-useless-catch
import { model, Schema, type InferSchemaType } from "mongoose";
import { applyEncryption } from "@repo/encryption";
import { generateCipher, getNextCipherChar } from "@repo/utils";
import { UserDetails } from "./userDetails";

const schema = new Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
      personal: true,
      lookup: true,
    },
    type: {
      type: String,
      enum: ["person", "company"],
      required: true,
      default: "person",
    },
    cipher: {
      type: String,
      unique: true,
      sparse: true,
    },
    role: {
      type: Schema.Types.ObjectId,
      ref: "Role",
      required: true,
    },
    lock: {
      type: {
        status: { type: Boolean, default: false },
        reason: { type: String },
      },
    },
    archivedAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
    virtuals: {
      userDetail: {
        options: {
          ref: "UserDetails",
          localField: "_id",
          foreignField: "user",
          justOne: true,
        },
      },
      dueInvoicesNumber: {
        options: {
          ref: "Invoice",
          localField: "_id",
          foreignField: "user",
          // match: { status: InvoiceStatusEnum.OVERDUE },
          count: true,
        },
      },
      dueInvoices: {
        options: {
          ref: "Invoice",
          localField: "_id",
          foreignField: "user",
        },
      },
    },
    toJSON: {
      virtuals: true,
    },
    toObject: {
      virtuals: true,
    },
  },
);

// Instance method to generate a cipher for the user
schema.methods.generateCipher = async function () {
  // eslint-disable-next-line @typescript-eslint/no-this-alias
  const userDoc = this;

  if (userDoc.cipher) {
    return userDoc.cipher; // Already has a cipher
  }

  // eslint-disable-next-line no-useless-catch
  try {
    // Get the user details to access the date of birth and name
    const userDetails = await UserDetails.findOne({ user: userDoc._id });
    if (!userDetails?.dob || !userDetails.firstName || !userDetails.lastName) {
      throw new Error(
        "Date of birth, first name, and last name are required to generate cipher",
      );
    }
    // Generate the base cipher
    const baseCipher = generateCipher(
      userDetails.firstName,
      userDetails.lastName,
      userDetails.dob.toISOString(),
    );
    // Check for existing ciphers with the same pattern
    const existingCiphers = await User.find({
      cipher: { $regex: new RegExp(`^${baseCipher}`, "i") },
    }).select("cipher");
    const cipherValues = existingCiphers.map((item: any) => item.cipher);
    // Get the next available character to append to the base cipher
    const nextChar = getNextCipherChar(cipherValues);
    const finalCipher = baseCipher + nextChar;
    // Update the user document with the new cipher
    userDoc.cipher = finalCipher;
    await userDoc.save();
    return finalCipher;
  } catch (error) {
    throw error;
  }
};

// Pre-save hook to generate a cipher for the user
schema.pre("save", async function (next) {
  // eslint-disable-next-line @typescript-eslint/no-this-alias
  const userDoc = this;

  if (userDoc.isNew && !userDoc.cipher) {
    try {
      const userDetails = await UserDetails.findOne({
        user: userDoc._id,
      }).select("dob firstName lastName");
      if (
        !userDetails?.dob ||
        !userDetails.firstName ||
        !userDetails.lastName
      ) {
        return next();
      }
      const baseCipher = generateCipher(
        userDetails.firstName,
        userDetails.lastName,
        userDetails.dob.toISOString(),
      );
      const existingCiphers = await User.find({
        cipher: { $regex: new RegExp(`^${baseCipher}`, "i") },
      }).select("cipher");
      const cipherValues = existingCiphers.map((item: any) => item.cipher);
      const nextChar = getNextCipherChar(cipherValues);
      const finalCipher = baseCipher + nextChar;
      userDoc.cipher = finalCipher;
      return next();
    } catch (error) {
      return next(error as Error);
    }
  }

  next();
});

// Cascade delete UserDetail when User is deleted
schema.pre(
  "deleteOne",
  { document: true, query: false },
  async function (next) {
    try {
      await UserDetails.deleteOne({ user: this._id });
      next();
    } catch (error) {
      next(error as Error);
    }
  },
);

schema.plugin(applyEncryption, {
  excludeFields: ["role"],
});

// Data retention plugin removed; functionality migrated elsewhere.

export type User = InferSchemaType<typeof schema>;
export interface ExtendedUser extends User {
  isArchived: boolean;
  archivedAt: Date | null;
  deleteAt: Date | null;
  softDelete(): Promise<void>;
  restore(): Promise<void>;
}

export const User = model("User", schema);
