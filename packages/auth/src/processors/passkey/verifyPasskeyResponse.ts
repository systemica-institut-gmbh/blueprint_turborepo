import {
  verifyAuthenticationResponse,
  type AuthenticationResponseJSON,
  type WebAuthnCredential,
} from "@simplewebauthn/server";
import { Passkey } from "../../models/passkey";
import { Types } from "mongoose";

/**
 * Placeholder verifier for Passkey responses.
 * Implement real WebAuthn verification as needed.
 */
export async function verifyPasskeyResponseProcessor(
  passkeyDetails: (Passkey & { _id: Types.ObjectId })[],
  response: AuthenticationResponseJSON,
  expectedChallenge: string,
): Promise<boolean> {
  if (!expectedChallenge) throw new Error("Challenge expired or missing");
  const authenticator = passkeyDetails.find(
    (pk: Passkey) => pk.credentialId === response.id,
  );
  if (!authenticator) throw new Error("Passkey not found");

  // Convert the comma-separated string of numbers to Uint8Array
  const publicKeyArray = new Uint8Array(
    authenticator.publicKey.split(",").map(Number),
  );

  const credential: WebAuthnCredential = {
    id: authenticator.credentialId,
    publicKey: publicKeyArray,
    counter: authenticator.counter || 0,
  };

  const verification = await verifyAuthenticationResponse({
    response,
    expectedChallenge,
    expectedOrigin: process.env.FRONTEND_BASE_URL!,
    expectedRPID: process.env.RPID!,
    credential,
  });

  if (verification.verified) {
    // Update the counter in the Passkey document
    await Passkey.findByIdAndUpdate(authenticator?._id, {
      counter: verification.authenticationInfo.newCounter,
    });
    return true;
  }

  return false;
}
