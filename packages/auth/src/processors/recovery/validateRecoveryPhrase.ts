import { type AuthDetail } from "../../models/authDetail";

export const validateRecoveryPhraseProcessor = async (
  authDetail: AuthDetail,
  recoveryCodes: string,
): Promise<boolean> => {
  if (!authDetail.recoveryCodes) {
    return false;
  }

  return authDetail.recoveryCodes === recoveryCodes;
};
