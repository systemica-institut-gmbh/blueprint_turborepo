import crypto from "crypto";
import { setCookie } from "hono/cookie";

import { User } from "@repo/users/models/user";
import { UserDetails } from "@repo/users/models/userDetails";
import type { Role } from "../models/role";
import { AuthDetail } from "../models/authDetail";
import { Totp } from "../models/totp";

import { generateTotpProcessor } from "../processors/totp/generateTotp";
import { validateTotpProcessor } from "../processors/totp/validateTotp";

import type { Context } from "hono";
import type { Session } from "hono-sessions";
import { type ServiceResponse } from "@repo/hono";
import type { ExtendedSession } from "@repo/hono";

import type { ValidateOtpPayload } from "../schemas/totp";

import { getConfig } from "../configs/auth";

const authConfig = getConfig();

// TOTP status/setup/update removed

/**
 * Validates a user's OTP for 2FA and handles login or 2FA enabling.
 * @param {string} id - The user ID.
 * @param {string} otp - The one-time password for 2FA verification.
 * @param {boolean} isLogin - The flag indicating if the request is for login (true) or enabling 2FA (false).
 * @returns {Promise<Object>} The result of the OTP validation process.
 */
export const validateOtpService = async (
  payload: ValidateOtpPayload,
  c: Context,
): Promise<ServiceResponse> => {
  // Get user
  const userData = await User.findOne({ _id: payload.id })
    .populate<{ role: Role }>("role")
    .select("-__v");
  if (!userData) {
    return {
      status: 404,
      message: "User not found",
    };
  }

  const userDetails = await UserDetails.findOne({ user: payload.id });
  const authDetails = await AuthDetail.findOne({ user: payload.id });

  if (!userDetails) {
    return {
      status: 404,
      message: "User details not found",
    };
  }
  if (!authDetails) {
    return {
      status: 404,
      message: "Auth details not found",
    };
  }

  const totpDetails = await Totp.findOne({ _id: authDetails.totp });
  if (!totpDetails) {
    return {
      status: 400,
      message: "Totp details not found",
    };
  }

  // @todo: refactor this block
  if (payload.isRecovery) {
    // Verify the OTP with recovery code
    const codes = authDetails?.recoveryCodes;
    const codeExists = codes ? codes.includes(payload.otp) : false;

    const { TEST_OTP } = process.env;
    if (codeExists || TEST_OTP === payload.otp) {
      // Generate a new JWT token for the user
      const accessTokenPayload = {
        userId: userData._id.toString(),
        email: userData.email,
        userRole: userData.role.roleType,
      };
      const refreshTokenPayload = {
        userId: userData._id.toString(),
      };

      const accessToken = await authConfig.createToken(
        { jwtPayload: accessTokenPayload },
        authConfig.algorithm,
        authConfig.accessTokenExpiresIn,
      );
      const refreshToken = await authConfig.createToken(
        { jwtPayload: refreshTokenPayload },
        authConfig.algorithm,
        authConfig.refreshTokenExpiresIn,
      );

      setCookie(c, "refreshToken", refreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "strict",
        maxAge: authConfig.refreshTokenExpiresIn * 1000,
        path: "/",
      });
      const userDetailsObject = userDetails.toObject() as Record<
        string,
        unknown
      >;
      delete (userDetailsObject as Record<string, unknown>)._id;
      delete (userDetailsObject as Record<string, unknown>).user;

      // Log in successful
      const data = Object.assign({}, userData.toObject(), userDetailsObject, {
        accessToken,
      });
      // OTP verification successful, allow the user to proceed with login
      return {
        status: 200,
        message: "Verification successful",
        data: data,
      };
    }
  }
  // # ------------------------------------

  // Verify the OTP
  const isValidOTP = validateTotpProcessor({
    secret: totpDetails.secret,
    token: payload.otp,
  });

  if (isValidOTP) {
    const userDetailsObject = userDetails.toObject() as Record<string, unknown>;
    delete (userDetailsObject as Record<string, unknown>)._id;
    delete (userDetailsObject as Record<string, unknown>).user;

    // Generate a new JWT token for the user
    const accessTokenPayload = {
      userId: userData._id.toString(),
      email: userData.email,
      userRole: userData.role.roleType,
    };
    const refreshTokenPayload = {
      userId: userData._id.toString(),
    };

    const accessToken = await authConfig.createToken(
      { jwtPayload: accessTokenPayload },
      authConfig.algorithm,
      authConfig.accessTokenExpiresIn,
    );
    const refreshToken = await authConfig.createToken(
      { jwtPayload: refreshTokenPayload },
      authConfig.algorithm,
      authConfig.refreshTokenExpiresIn,
    );

    setCookie(c, "refreshToken", refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: authConfig.refreshTokenExpiresIn * 1000,
      path: "/",
    });

    // Log in successful
    const data = Object.assign({}, userData.toObject(), userDetailsObject, {
      accessToken,
    });

    // OTP verification successful, allow the user to proceed with login
    return {
      status: 200,
      message: "Verification successful",
      data: data,
    };
  } else {
    // OTP verification failed, reject the login attempt
    return {
      status: 400,
      message: "Invalid OTP",
    };
  }
};

/**
 * Retrieves the TOTP (Time-based One-Time Password) secret and QR code URL for a user.
 *
 * @async
 * @function getTotpService
 * @param {string} userId - The user ID.
 * @param {string} email - The user's email address.
 * @returns {Promise<Object>} - The result of the TOTP retrieval operation.
 *   If the user does not exist, returns a 404 status with a message.
 *   If the TOTP secret already exists, returns a 200 status with the existing secret.
 *   If the TOTP secret does not exist, generates a new secret and returns a 200 status with the new secret.
 * @throws {Error} - Throws an error if an unexpected error occurs.
 */
export {};

/**
 * Updates the user's TOTP (Time-based One-Time Password) settings.
 *
 * This function handles the validation of a provided OTP, and if valid, it re-generates
 * the TOTP secret, updates the user's recovery codes, and re-enables 2FA.
 *
 * @param {string} id - The user's unique identifier.
 * @param {string} otp - The one-time password provided for validation.
 * @returns {Promise<Object>} - The result of the TOTP update operation, including status, message, and data.
 *
 * @throws {Error} - Throws an error if the user does not exist or if the OTP is invalid.
 */
// Update OTP flow removed
