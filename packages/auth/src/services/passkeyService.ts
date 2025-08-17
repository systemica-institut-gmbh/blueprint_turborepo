import * as crypto from "crypto";

import {
  generateRegistrationOptions,
  generateAuthenticationOptions,
  type AuthenticatorTransportFuture,
} from "@simplewebauthn/server";

import { User } from "@repo/users/models/user";
import { Passkey } from "../models/passkey";
import { AuthDetail } from "../models/authDetail";

import { type ServiceResponse } from "@repo/shared/interfaces/http/response";
import type { Session } from "hono-sessions";
import type { ExtendedSession } from "@repo/shared/interfaces/http/session";
import type { ValidatePasskeySignupOptionPayload } from "../schemas/authSchema";
/**
 * Generates authentication options for a user based on their email.
 *
 * This function checks if a user exists with the given email, and if so, it updates the user's authentication
 * details to enable two-factor authentication (2FA). It then generates and returns the authentication options.
 *
 * @param {string} email - The email address of the user for whom to generate authentication options.
 * @returns {Promise<Object>} A promise that resolves to an object containing the status, message, and authentication options data.
 *
 * @throws {Error} Throws an error if the user does not exist or if there is an issue with the authentication details.
 */

export const generateRegistrationOptionService = async (
  payload: ValidatePasskeySignupOptionPayload,
  session: Session<ExtendedSession>
): Promise<ServiceResponse> => {
  try {
    const challenge = crypto.randomUUID();
    session.set("email", payload.email);

    const authOptions = await generateRegistrationOptions({
      challenge,
      rpID: process.env.RPID ?? "localhost",
      timeout: 60000,
      rpName: process.env.RP_NAME ?? "Blueprint Application",
      userName: `${payload.firstName} ${payload.lastName}`,
    });

    session.set("secrets", {
      passkeyChallenge: authOptions.challenge,
    });

    return {
      status: 201,
      message: "Generated registration options",
      authOptions,
    };
  } catch (error) {
    throw error;
  }
};

export const generateSigninOptionService = async (
  session: Session<ExtendedSession>
): Promise<ServiceResponse> => {
  try {
    const email = session.get("email");

    if (!email) {
      return {
        status: 400,
        message: "Session expired. Please try again.",
      };
    }
    // Fetch the user by email
    const user = await User.findOne({ email: email });

    if (!user) {
      return {
        status: 404,
        message: "User not found",
      };
    }

    // Populate passkeys field with proper typing
    const userAuthDetails = await AuthDetail.findOne({
      user: user._id,
    }).populate<{ passkeys: Passkey[] }>("passkeys");

    if (
      !userAuthDetails ||
      !userAuthDetails.passkeys ||
      userAuthDetails.passkeys.length === 0
    ) {
      return {
        status: 404,
        message: "No passkey found for this user.",
      };
    }

    // ✅ Secure, binary-safe challenge
    const challengeBuffer = crypto.randomBytes(32);
    const challengeBase64 = challengeBuffer.toString("base64url");

    session.set("email", email);
    session.set("secrets", {
      passkeyChallenge: challengeBase64,
    });
    // Create the authentication options
    const allowCredentials = userAuthDetails.passkeys.map((key) => ({
      id: key.credentialId,
      transports: (key.transports ?? [
        "internal",
        "usb",
        "ble",
        "nfc",
      ]) as AuthenticatorTransportFuture[],
    }));

    const authOptions = await generateAuthenticationOptions({
      timeout: 60000,
      rpID: process.env.RPID ?? "localhost",
      userVerification: "preferred",
      allowCredentials,
      challenge: challengeBuffer,
    });

    return {
      status: 201,
      message: "Generated signin options",
      authOptions,
    };
  } catch (error) {
    console.error("Error in generateLoginOptionService:", error);
    throw error;
  }
};
