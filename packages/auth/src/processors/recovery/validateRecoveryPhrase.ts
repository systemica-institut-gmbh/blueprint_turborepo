import { type AuthDetails } from "../../models/authDetail";

export const validateRecoveryPhraseProcessor = async (
  authDetails: AuthDetails,
  recoveryCodes: string,
): Promise<boolean> => {
  if (!authDetails.recoveryCodes) {
    return false;
  }

  return authDetails.recoveryCodes === recoveryCodes;
};
