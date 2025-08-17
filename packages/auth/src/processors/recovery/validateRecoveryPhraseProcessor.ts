import { type AuthDetail } from "../../models/authDetail";

export const validateRecoveryPhraseProcessor = async (
  authDetail: AuthDetail,
  recoveryCodes: string
): Promise<boolean> => {
  try {
    if (!authDetail.recoveryCodes) {
      return false; // No recovery codes available
    }

    if (!(authDetail.recoveryCodes === recoveryCodes)) {
      return false; // Invalid recovery phrase
    }

    return true;
  } catch (error) {
    throw error;
  }
};
