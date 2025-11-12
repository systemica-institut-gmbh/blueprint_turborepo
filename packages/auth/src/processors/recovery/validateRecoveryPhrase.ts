import { type AuthDetail } from "../../models/authDetail";

export const validateRecoveryPhraseProcessor = async (
  authDetails: AuthDetail,
  recoveryCodes: string,
): Promise<boolean> => {
  if (!authDetails.recoveryCodes) {
    return false;
  }

  return authDetails.recoveryCodes === recoveryCodes;
};
