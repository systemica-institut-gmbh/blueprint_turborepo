import type { Passkey } from "../../models/passkey";

/**
 * Placeholder verifier for Passkey responses.
 * Implement real WebAuthn verification as needed.
 */
export async function verifyPasskeyResponseProcessor(
  _passkeyDetails: Passkey[],
  _response: unknown,
  _expectedChallenge: string,
): Promise<boolean> {
  return false;
}
