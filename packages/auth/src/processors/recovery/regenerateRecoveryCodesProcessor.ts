import crypto from "crypto";
import { type Document } from "mongoose";

import { type AuthDetail } from "../../models/authDetail";

export const regenerateRecoveryCodesProcessor = async (
  authDetail: AuthDetail & Document,
  length: number
) => {
  try {
    if (!authDetail) {
      throw new Error("Auth details not found");
    }
    const newRecoveryCodes = Array.from(
      { length: length },
      () => crypto.randomBytes(2).toString("hex").toUpperCase() // 4-character hex code
    );
    const hyphenatedRecoveryCodes = newRecoveryCodes.join("-");

    authDetail.recoveryCodes = hyphenatedRecoveryCodes;
    authDetail.authDetailsUpdatedAt = new Date();
    await authDetail.save();

    return newRecoveryCodes;
  } catch (error) {
    throw error;
  }
};
