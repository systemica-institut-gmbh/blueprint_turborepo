import { model, Schema, type InferSchemaType } from "mongoose";
// import { applyEncryption } from "@rrfo/encryption";
import { applyDataRetentionPlugin } from "@repo/shared/plugins/retention";
import {
  generateCipher,
  getNextCipherChar,
} from "@repo/shared/utils/security/generateCipher";
import { UserDetails } from "./userDetails";
import { AuthDetail } from "@repo/auth/models/authDetail";
import { ResetPassword } from "@repo/auth/models/resetPassword";
// import { InvoiceStatusEnum } from "@blueprint/shared/interfaces/invoice/invoiceInterface";

const schema = new Schema(
  {
    firstName: {
      type: String,
      required: true,
    },
    lastName: {
      type: String,
      required: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
      personal: true,
      lookup: true,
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
  }
);

// Instance method to generate a cipher for the user
schema.methods.generateCipher = async function () {
  const userDoc = this;

  if (userDoc.cipher) {
    return userDoc.cipher; // Already has a cipher
  }

  try {
    // Get the user details to access the date of birth
    const userDetails = await UserDetails.findOne({ user: userDoc._id });
    if (!userDetails?.dob) {
      throw new Error("Date of birth is required to generate cipher");
    }
    // Generate the base cipher
    const baseCipher = generateCipher(
      userDoc.firstName,
      userDoc.lastName,
      userDetails.dob.toISOString()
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
  const userDoc = this;

  if (userDoc.isNew && !userDoc.cipher) {
    try {
      const userDetails = await UserDetails.findOne({ user: userDoc._id })
        .findOne({ user: userDoc._id })
        .select("dob");
      if (!userDetails?.dob) {
        return next();
      }
      const baseCipher = generateCipher(
        userDoc.firstName,
        userDoc.lastName,
        userDetails.dob.toISOString()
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

// schema.plugin(applyEncryption, {
//   excludeFields: ["role"],
// });

schema.plugin(applyDataRetentionPlugin, {
  retentionDays: 30,
  emailSchedules: [
    {
      day: 0,
      subject: "You've deleted your account",
      templateName: "deletionDay0",
    },
    {
      day: 7,
      subject: "Reminder: Account deletion in 23 days",
      templateName: "deletionDay7",
    },
    {
      day: 29,
      subject: "Final Notice: Account deletion tomorrow",
      templateName: "deletionDay29",
    },
  ],
  cascadeDelete: async (userId) => {
    await AuthDetail.deleteMany({ user: userId });
    // await BillingProfile.deleteMany({ user: userId });
    // await Cycle.deleteMany({ user: userId });
    // await Referral.deleteMany({ user: userId });
    await ResetPassword.deleteMany({ user: userId });
    await UserDetails.deleteMany({ user: userId });
    // await UserCaldavDetails.deleteMany({ user: userId });

    // Find all tickets created by the user
    // const tickets = await Ticket.find({ creator: userId });
    // for (const ticket of tickets) {
    //   await mongoose.model("TicketNote").deleteMany({ ticket: ticket._id });
    //   await mongoose
    //     .model("TicketTimeKeeping")
    //     .deleteMany({ ticket: ticket._id });

    //   const messages = await mongoose
    //     .model("TicketMessage")
    //     .find({ ticket: ticket._id });
    //   for (const msg of messages) {
    //     for (const attachment of msg.attachments || []) {
    //       await mongoose
    //         .model("TicketAttachment")
    //         .findByIdAndDelete(attachment);
    //     }
    //   }

    //   await mongoose.model("TicketMessage").deleteMany({ ticket: ticket._id });
    // }

    // await mongoose.model("Ticket").deleteMany({ creator: userId });
  },
});

export type User = InferSchemaType<typeof schema>;
export interface ExtendedUser extends User {
  isArchived: boolean;
  archivedAt: Date | null;
  deleteAt: Date | null;
  softDelete(): Promise<void>;
  restore(): Promise<void>;
}

export const User = model("User", schema);
