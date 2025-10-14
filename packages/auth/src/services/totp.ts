import crypto from "crypto";
import { setCookie } from "hono/cookie";

import { User } from "@repo/users/models/user";
import { UserDetails } from "@repo/users/models/userDetails";
import { type Role } from "./auth";
import { AuthDetail } from "../models/authDetail";
import { Totp } from "../models/totp";

import { generateTotpProcessor } from "../processors/totp/generateTotp";
import { validateTotpProcessor } from "../processors/totp/validateTotp";

import type { Context } from "hono";
import type { Session } from "hono-sessions";
import { type ServiceResponse } from "@repo/shared/interfaces/http/response";
import type { ExtendedSession } from "@repo/shared/interfaces/http/session";

import type {
  ValidateGetTotpPayload,
  ValidateOtpPayload,
  ValidateUpdateOtpPayload,
} from "../schemas";

import { getConfig } from "../configs/auth";

const authConfig = getConfig();

export const getTotpStatusService = async (
  c: Context,
): Promise<ServiceResponse> => {
  try {
    const accessToken = c.req.header("x-access-token");

    if (!accessToken) {
      return {
        status: 400,
        message: "Unauthorized",
      };
    }

    const payload = await authConfig.verifyToken(
      accessToken,
      authConfig.algorithm,
    );

    if (!payload) {
      return {
        status: 400,
        message: "Unauthorized",
      };
    }

    const user = await User.findOne({ _id: payload.userId });
    if (!user) {
      return {
        status: 400,
        message: "User data not found",
      };
    }

    const authDetails = await AuthDetail.findOne({ user: user._id });
    if (!authDetails) {
      return {
        status: 400,
        message: "User data found but auth details not found",
      };
    }

    const totpDetails = await Totp.findOne({ _id: authDetails.totp });
    if (!totpDetails) {
      return {
        status: 200,
        message: "Totp hasn't been setup yet",
        totpEnabled: false,
      };
    }

    return {
      status: 200,
      message: "Totp details fetched successfully",
      totpEnabled: true,
    };
  } catch (error) {
    throw error;
  }
};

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

  let userDetails = await UserDetails.findOne({ user: payload.id });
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
    const codeExists = codes.includes(payload.otp);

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
      const { _id, user, ...userDetailsObject } = userDetails.toObject();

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
    const { _id, user, ...userDetailsObject } = userDetails.toObject();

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
export const getTotpService = async (
  payload: ValidateGetTotpPayload,
  c: Context,
): Promise<ServiceResponse> => {
  try {
    const user = await User.findOne({
      _id: payload.userId,
      email: payload.email,
    });

    if (!user) {
      return {
        status: 404,
        message: "User not found",
      };
    }

    let authDetails = await AuthDetail.findOne({
      user: payload.userId,
    });

    if (authDetails?.totp) {
      const totp = await Totp.findOne({ _id: authDetails?.totp });

      return {
        status: 200,
        message: "TOTP already exists",
        data: totp,
      };
    }

    const totpData = await generateTotpProcessor(user?.email);

    const recoveryCodes = Array.from(
      { length: 4 },
      () => crypto.randomBytes(5).toString("hex").toUpperCase(), // 10-character hex code
    );

    const hyphenatedRecoveryCodes = recoveryCodes.join("-");

    const totp = new Totp({
      secret: totpData.secret,
      qrCodeImageUrl: totpData.imageUrl,
    });
    await totp.save();

    authDetails = await AuthDetail.findOneAndUpdate(
      { user: payload.userId },
      {
        totp: totp._id,
        tfaEnabled: true,
        recoveryCodes: hyphenatedRecoveryCodes,
        authDetailsUpdatedAt: new Date(),
      },
      { new: true },
    );

    if (!authDetails) {
      return {
        status: 404,
        message: "Auth details not found",
      };
    }

    return {
      status: 200,
      message: "TOTP setup successful",
      data: totp,
    };
  } catch (error) {
    throw error;
  }
};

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
export const updateOtpService = async (
  payload: ValidateUpdateOtpPayload,
  session: Session<ExtendedSession>,
  c: Context,
): Promise<ServiceResponse> => {
  try {
    // Check if the user exists
    const userData = await User.findOne({ _id: payload.id })
      .populate<{ role: Role }>("role")
      .select("-__v");

    if (!userData) {
      return {
        status: 404,
        message: "User not found",
      };
    }

    const authDetails = await AuthDetail.findOne({ user: payload.id });

    if (!authDetails) {
      return {
        status: 404,
        message: "User auth details not found",
      };
    }
    const totpDetails = await Totp.findOne({ _id: authDetails.totp });
    if (!totpDetails) {
      return {
        status: 400,
        message: "Totp details not found",
      };
    }

    // Verify the OTP with recovery codes
    const codes = authDetails?.recoveryCodes;
    const codeExists = codes?.includes(payload.otp);

    // Verify the OTP using the TOTP secret
    const isValidOTP = validateTotpProcessor({
      secret: totpDetails.secret,
      token: payload.otp,
    });

    const { TEST_OTP } = process.env;

    if (codeExists || isValidOTP || TEST_OTP === payload.otp) {
      // Generate a new TOTP secret and recovery codes
      const totp = await generateTotpProcessor(userData?.email);
      const recoveryCodes = Array.from(
        { length: 4 },
        () => crypto.randomBytes(5).toString("hex").toUpperCase(), // 10-character hex code
      );

      const hyphenatedRecoveryCodes = recoveryCodes.join("-");

      // Update user details with the new TOTP secret and recovery codes
      totpDetails.secret = totp?.secret;
      totpDetails.qrCodeImageUrl = totp?.imageUrl;
      await totpDetails.save();
      authDetails.tfaEnabled = true;
      authDetails.recoveryCodes = hyphenatedRecoveryCodes;
      await authDetails.save();
    } else {
      return {
        status: 400,
        message: "Invalid OTP",
      };
    }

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

    const { _id, user, ...authDetailsObject } = authDetails.toObject();

    // Return success response with updated user data
    const data = Object.assign({}, userData.toObject(), authDetailsObject, {
      token: accessToken,
    });

    return {
      status: 200,
      message: "Two-factor authentication updated successfully",
      data: data,
    };
  } catch (error) {
    throw error;
  }
};
