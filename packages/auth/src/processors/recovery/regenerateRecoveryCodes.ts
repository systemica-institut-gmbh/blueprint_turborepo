import crypto from "crypto";
import { type Document } from "mongoose";

import { type AuthDetails } from "../../models/authDetail";

export const regenerateRecoveryCodesProcessor = async (
  authDetails: AuthDetails & Document,
  length: number,
) => {
  if (!authDetails) {
    throw new Error("Auth details not found");
  }
  const newRecoveryCodes = Array.from({ length }, () =>
    crypto.randomBytes(2).toString("hex").toUpperCase(),
  );
  const hyphenatedRecoveryCodes = newRecoveryCodes.join("-");

  authDetails.recoveryCodes = hyphenatedRecoveryCodes;
  authDetails.authDetailsUpdatedAt = new Date();
  await authDetails.save();

  return newRecoveryCodes;
};
