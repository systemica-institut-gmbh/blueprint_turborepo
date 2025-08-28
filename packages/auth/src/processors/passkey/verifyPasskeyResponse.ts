import { Passkey } from "../../models/passkey";

import {
  verifyAuthenticationResponse,
  type AuthenticationResponseJSON,
  type WebAuthnCredential,
} from "@simplewebauthn/server";
import { Types } from "mongoose";

/**
 * Verifies the authentication response from a user using the passkey
 * @param passkeyDetails The passkey details of the user
 * @param response The authentication response from the user
 * @param expectedChallenge The expected challenge string
 * @returns A boolean indicating whether the authentication was successful
 */
export const verifyPasskeyResponseProcessor = async (
  passkeyDetails: (Passkey & { _id: Types.ObjectId })[],
  response: AuthenticationResponseJSON,
  expectedChallenge: string
) => {
  if (!expectedChallenge) throw new Error("Challenge expired or missing");
  const authenticator = passkeyDetails.find(
    (pk: Passkey) => pk.credentialId === response.id
  );
  if (!authenticator) throw new Error("Passkey not found");

  // Convert the comma-separated string of numbers to Uint8Array
  const publicKeyArray = new Uint8Array(
    authenticator.publicKey.split(",").map(Number)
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
};
