import mongoose, { Types } from "mongoose";
// import { workerNames } from "@repo/shared/constants/worker";
import { verifyRegistrationResponse } from "@simplewebauthn/server";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import speakeasy from "speakeasy";
import type { Session } from "hono-sessions";

import { UserDetails, User } from "@repo/users";
import { AuthDetails } from "../models/authDetail";
import { AuthMethod } from "../interfaces/auth";
import { Password } from "../models/password";
import { ResetPassword } from "../models/resetPassword";
import { Passkey } from "../models/passkey";
import { Totp } from "../models/totp";
import { Role } from "../models/role";
import { EmailOtp } from "../models/emailOtp";

import { validateTotpProcessor } from "../processors/totp/validateTotp";
import { renderEmailTemplateProcessor, sendEmail } from "@repo/emails";
import { verifyPasskeyResponseProcessor } from "../processors/passkey/verifyPasskeyResponse";
import { validateRecoveryPhraseProcessor } from "../processors/recovery/validateRecoveryPhrase";
import { regenerateRecoveryCodesProcessor } from "../processors/recovery/regenerateRecoveryCodes";

// email transport handled via sendEmail service (env-configured)
import { type ServiceResponse } from "@repo/hono";
import { TaskUtils } from "@repo/tasks";
import { baseRoleTypes } from "../constants/role";

import { getConfig } from "../configs/auth";

import { type CookieOptions } from "hono/utils/cookie";
import type {
  ValidateAccountRecoveryPayload,
  ValidateFactorSigninPayload,
  ValidateSignupPayload,
  ValidateUpdateAuthPreferencePayload,
} from "../schemas/auth";
import type { ValidateResetPasswordPayload } from "../schemas/password";
import type { ValidateDisable2FAPayload } from "../schemas/totp";
import type { ExtendedSession } from "@repo/hono";
import type { Context } from "hono";
import { setCookie, deleteCookie, getCookie } from "hono/cookie";

const REFRESH_COOKIE_OPTIONS: CookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "strict",
  path: "/",
};

// const { email: emailQueue } = workerNames;
const authConfig = getConfig();

/**
 * 1st Screen: Email submission.
 */
export const emailSigninService = async (
  email: string,
  session: Session<ExtendedSession>,
): Promise<ServiceResponse> => {
  const user = await User.findOne({ email });
  if (!user) {
    return {
      status: 200,
      message: "User not found.",
      nextScreen: "/auth/signup/email",
    };
  }

  const authDetails = await AuthDetails.findOne({ user: user._id });
  if (!authDetails) {
    return {
      status: 400,
      message: "User found but no auth detail found.",
    };
  }

  const authMethods = {
    current: authDetails.authMethods[0] ?? AuthMethod.PASSWORD,
    methods: authDetails.authMethods.map((method) => ({
      name: method,
      isCompleted: false,
    })),
  };

  if (
    !session.get("authMethods") ||
    JSON.stringify(authMethods) !== JSON.stringify(session.get("authMethods"))
  ) {
    session.set("email", email);
    session.set("firstFactorAttempts", 0);
    session.set("secondFactorAttempts", 0);
    session.set(
      "authMethods",
      authMethods as unknown as ExtendedSession["authMethods"],
    );
  }

  return {
    status: 200,
    message: "User found, moving to the first factor for signing in",
    authMethods,
    nextScreen: "/auth/signin/first-factor",
  };
};

/**
 * 2nd Screen: First Factor Authentication.
 * Depending on the auth method (e.g., password or TOTP), verify credentials.
 * - Track attempt counts.
 * - After 3 failed attempts, offer the reset method (like a password reset via
 *   email or a TOTP recovery code).
 * - After  7  failed  attempts,  suggest  account  recovery  using  the  recovery
 *   phrase.
 *
 * @async
 * @param {Request} req
 * @param {{
 *     password?: string;
 *     totp?: string;
 *     passkeyResponse?: AuthenticationResponseJSON;
 *   }} payload
 * @returns {Promise<ServiceResponse>}
 */
export const firstFactorSigninService = async (
  payload: ValidateFactorSigninPayload,
  session: Session<ExtendedSession>,
  c: Context,
): Promise<ServiceResponse> => {
  if (!session.get("email") || !session.get("authMethods")) {
    return {
      status: 400,
      message: "Session expired. Please try again.",
    };
  }

  const user = await User.findOne({ email: session.get("email") }).populate<{
    role: Role;
  }>({ path: "role" });

  if (!user) {
    return {
      status: 400,
      message: "User not found.",
      nextScreen: "/auth/signup/",
    };
  }
  const userDetail = await UserDetails.findOne({ user: user._id }).populate([
    { path: "avatar" },
  ]);

  const firstFactorAttempts = session.get("firstFactorAttempts") || 0;

  const authDetails = await AuthDetails.findOne({
    user: user._id,
  }).populate<{
    password: Password;
    totp: Totp;
    passkeys: Passkey[];
  }>([{ path: "password" }, { path: "totp" }, { path: "passkeys" }]);

  if (!authDetails) {
    return {
      status: 400,
      message: "User found but user's auth details not found.",
    };
  }

  let isValid = false;
  let recoveryOption = null;

  const authMethods = session.get("authMethods");
  if (firstFactorAttempts < 3) {
    if (
      payload.authFactorData.password &&
      authMethods?.current === AuthMethod.PASSWORD
    ) {
      await authDetails.populate("password");
      recoveryOption = authDetails.password?.recoveryOption;
      const isPasswordValid = await bcrypt.compare(
        payload.authFactorData.password,
        authDetails.password?.hash,
      );
      if (isPasswordValid) {
        isValid = true;
      }
    } else if (
      payload.authFactorData.totp &&
      authMethods?.current === AuthMethod.TOTP
    ) {
      await authDetails.populate("totp");
      recoveryOption = authDetails.totp?.recoveryOption;
      const isTOTPValid = validateTotpProcessor({
        secret: authDetails.totp?.secret,
        token: payload.authFactorData.totp,
      });
      if (isTOTPValid) {
        isValid = true;
      }
    } else if (
      payload.authFactorData.passkeyResponse &&
      authMethods?.current === AuthMethod.PASSKEYS
    ) {
      await authDetails.populate("passkeys");
      const passkeyDetails = await Passkey.find({
        _id: authDetails.passkeys,
      });

      if (!passkeyDetails) {
        return {
          status: 400,
          message: "Data not found",
        };
      }
      const isPasskeyValid = await verifyPasskeyResponseProcessor(
        passkeyDetails,
        payload.authFactorData.passkeyResponse,
        session.get("secrets")?.passkeyChallenge ?? "",
      );
      if (isPasskeyValid) {
        // Clear the passkeyChallenge from session after successful verification
        if (session.get("secrets")) {
          session.set("secrets", {
            ...session.get("secrets"),
            passkeyChallenge: undefined,
          });
        }
        isValid = true;
      }
    }
  }

  if (!isValid) {
    session.set(
      "firstFactorAttempts",
      (session.get("firstFactorAttempts") || 0) + 1,
    );
    const attempts = session.get("firstFactorAttempts") || 0;

    if (attempts >= 7) {
      return {
        status: 429,
        message:
          "Too many failed attempts. Please use your recovery phrase to reset your account.",
        nextScreen: "/auth/recovery",
      };
    }

    if (attempts >= 3) {
      const nextMethod = session
        .get("authMethods")
        ?.methods.find(
          (method: { isCompleted: boolean }) => !method.isCompleted,
        );

      if (nextMethod) {
        session.set("authMethods", {
          current: nextMethod.name,
          methods: session.get("authMethods")?.methods || [],
        });

        return {
          status: 403,
          message:
            "Multiple failed attempts. Would you like to reset using an alternate method?",
          authMethods: session.get("authMethods"),
          recoveryOption:
            recoveryOption || "Please contact support for recovery options.",
        };
      }
    }

    return {
      status: 403,
      message: "Invalid credentials. Please try again.",
    };
  }

  session
    .get("authMethods")
    ?.methods.find((method: { name: string; isCompleted: boolean }) => {
      if (method.name === session.get("authMethods")?.current) {
        method.isCompleted = true;
      }
    });

  if (session.get("authMethods")?.methods?.length) {
    const completedMethods = session
      .get("authMethods")
      ?.methods.filter(
        (method: { isCompleted: boolean }) => method.isCompleted,
      );

    if (completedMethods?.length && completedMethods.length < 2) {
      const nextMethod = session
        .get("authMethods")
        ?.methods.find(
          (method: { isCompleted: boolean }) => !method.isCompleted,
        );

      if (nextMethod) {
        session.set("authMethods", {
          current: nextMethod.name,
          methods: session.get("authMethods")?.methods || [],
        });

        return {
          status: 200,
          message:
            "First factor verified. Proceeding to second factor authentication.",
          authMethods: session.get("authMethods"),
          nextScreen: "/auth/signin/second-factor",
        };
      }
    }
    const nextMethod = session
      .get("authMethods")
      ?.methods.find((method: { isCompleted: boolean }) => !method.isCompleted);
    if (nextMethod) {
      session.set("authMethods", {
        current: nextMethod.name,
        methods: session.get("authMethods")?.methods || [],
      });

      return {
        status: 200,
        message:
          "First factor verified. Proceeding to second factor authentication.",
        authMethods: session.get("authMethods"),
        nextScreen: "/auth/signin/second-factor",
      };
    }
  }

  const accessTokenPayload = {
    userId: user._id.toString(),
    email: user.email,
    userRole: user.role?.roleType,
  };

  const refreshTokenPayload = {
    userId: user._id.toString(),
    userRole: user.role?.roleType,
  };

  // Otherwise, login is successful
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
    ...REFRESH_COOKIE_OPTIONS,
    maxAge: authConfig.refreshTokenExpiresIn * 1000,
  });

  return {
    status: 200,
    message: "Successfully signed in",
    user: {
      id: user._id,
      email: user.email,
      firstName: userDetail?.firstName,
      lastName: userDetail?.lastName,
      role: user.role,
      title: userDetail?.title,
      dob: userDetail?.dob,
      avatar: userDetail?.avatar,
      address: userDetail?.address,
      website: userDetail?.website,
      phone: userDetail?.phone,
    },
    accessToken,
  };
};

/**
 * 3rd Screen: Second Factor Authentication.
 * Depending on the auth method (e.g., password or TOTP), verify credentials.
 * - Track attempt counts.
 * - After 3 failed attempts, offer the reset method (like a password reset via
 *   email or a TOTP recovery code).
 * - After  7  failed  attempts,  suggest  account  recovery  using  the  recovery
 *   phrase.
 *
 * @async
 * @param {Request} req
 * @param {{
 *     password?: string;
 *     totp?: string;
 *     passkeyResponse?: AuthenticationResponseJSON;
 *   }} authFactorData
 * @returns {Promise<ServiceResponse>}
 */
export const secondFactorSigninService = async (
  payload: ValidateFactorSigninPayload,
  session: Session<ExtendedSession>,
  c: Context,
): Promise<ServiceResponse> => {
  if (!session.get("email") || !session.get("authMethods")) {
    return {
      status: 400,
      message: "Session expired. Please try again.",
    };
  }

  const user = await User.findOne({ email: session.get("email") }).populate<{
    role: Role;
  }>({ path: "role", select: "-__v" });
  if (!user) {
    return {
      status: 400,
      message: "User not found.",
      nextScreen: "/auth/signup/",
    };
  }
  const userDetail = await UserDetails.findOne({ user: user._id }).populate(
    "avatar",
  );

  const secondFactorAttempts = session.get("secondFactorAttempts") || 0;

  const authDetails = await AuthDetails.findOne({
    user: user._id,
  }).populate<{
    password: Password;
    totp: Totp;
    passkeys: Passkey[];
  }>([{ path: "password" }, { path: "totp" }, { path: "passkeys" }]);
  if (!authDetails) {
    return {
      status: 400,
      message: "Data not found",
    };
  }

  let isValid = false;
  let recoveryOption = null;
  const authMethods = session.get("authMethods");
  if (secondFactorAttempts < 3) {
    if (
      payload.authFactorData.password &&
      authMethods?.current === AuthMethod.PASSWORD
    ) {
      await authDetails.populate("password");
      recoveryOption = (authDetails.password as unknown as Password)
        .recoveryOption;
      const isPasswordValid = await bcrypt.compare(
        payload.authFactorData.password,
        (authDetails.password as unknown as Password).hash,
      );
      if (isPasswordValid) {
        isValid = true;
      }
    } else if (
      payload.authFactorData.totp &&
      authMethods?.current === AuthMethod.TOTP
    ) {
      await authDetails.populate("totp");
      recoveryOption = (authDetails.totp as unknown as Totp).recoveryOption;
      const isTOTPValid = validateTotpProcessor({
        secret: (authDetails.totp as unknown as Totp).secret,
        token: payload.authFactorData.totp,
      });
      if (!isTOTPValid) {
        isValid = false;
      }
    } else if (
      payload.authFactorData.passkeyResponse &&
      authMethods?.current === AuthMethod.PASSKEYS
    ) {
      const passkeyDetails = await Passkey.find({
        _id: { $in: authDetails.passkeys },
      });

      if (!passkeyDetails?.length) {
        return {
          status: 400,
          message: "Passkey data not found",
        };
      }
      const isPasskeyValid = await verifyPasskeyResponseProcessor(
        passkeyDetails,
        payload.authFactorData.passkeyResponse,
        session.get("secrets")?.passkeyChallenge ?? "",
      );
      if (isPasskeyValid) {
        // Clear the passkeyChallenge from session after successful verification
        if (session.get("secrets")) {
          session.set("secrets", {
            ...session.get("secrets"),
            passkeyChallenge: undefined,
          });
        }
        isValid = true;
      }
    }
  }

  if (!isValid) {
    session.set(
      "secondFactorAttempts",
      (session.get("secondFactorAttempts") || 0) + 1,
    );
    const attempts = session.get("secondFactorAttempts") || 0;

    if (attempts >= 7) {
      return {
        status: 429,
        message:
          "Too many failed attempts. Please use your recovery phrase to reset your account.",
        nextScreen: "/auth/recovery",
      };
    }

    if (attempts >= 3) {
      const nextMethod = session
        .get("authMethods")
        ?.methods.find(
          (method: { isCompleted: boolean }) => !method.isCompleted,
        );

      if (nextMethod) {
        session.set("authMethods", {
          current: nextMethod.name,
          methods: session.get("authMethods")?.methods || [],
        });

        return {
          status: 403,
          message:
            "Multiple failed attempts. Would you like to reset using an alternate method?",
          authMethods: session.get("authMethods"),
          recoveryOption:
            recoveryOption || "Please contact support for recovery options.",
        };
      }
    }

    return {
      status: 403,
      message: "Invalid credentials. Please try again.",
    };
  }

  const accessTokenPayload = {
    userId: user._id.toString(),
    email: user.email,
    userRole: user.role?.roleType,
  };

  const refreshTokenPayload = {
    userId: user._id.toString(),
    userRole: user.role?.roleType,
  };

  // Otherwise, login is successful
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
    ...REFRESH_COOKIE_OPTIONS,
    maxAge: authConfig.refreshTokenExpiresIn * 1000,
  });

  return {
    status: 200,
    message: "Successfully signed in",
    user: {
      id: user._id,
      email: user.email,
      firstName: userDetail?.firstName,
      lastName: userDetail?.lastName,
      role: user.role,
      title: userDetail?.title,
      dob: userDetail?.dob,
      avatar: userDetail?.avatar,
      address: userDetail?.address,
      website: userDetail?.website,
      phone: userDetail?.phone,
    },
    accessToken: accessToken,
  };
};

/**
 * Recovery Endpoint:
 * When the user opts to use the recovery phrase, bypass other requirements.
 * You  may  have  an  additional  manual  admin  verification  step  depending  on
 * flags.
 *
 * @async
 * @param {Request} req
 * @param {string} recoveryCodes
 * @returns {Promise<ServiceResponse>}
 */
export const accountRecoveryService = async (
  payload: ValidateAccountRecoveryPayload,
  session: Session<ExtendedSession>,
  c: Context,
): Promise<ServiceResponse> => {
  if (!session.get("email") || !session.get("authMethods")) {
    return {
      status: 400,
      message: "Session expired. Please try again.",
    };
  }

  const user = await User.findOne({ email: session.get("email") }).populate<{
    role: Role;
  }>({ path: "role", select: "-__v" });
  if (!user) {
    return {
      status: 400,
      message: "User not found",
    };
  }

  const userDetail = await UserDetails.findOne({ user: user._id }).populate(
    "avatar",
  );

  const authDetails = await AuthDetails.findOne({ user: user._id });
  if (!authDetails) {
    return {
      status: 400,
      message: "User auth data not found",
    };
  }

  const isValid = await validateRecoveryPhraseProcessor(
    authDetails,
    payload.recoveryCodes,
  );

  if (!isValid) {
    return {
      status: 400,
      message: "Invalid recovery phrase. Please try again.",
    };
  }

  if (authDetails?.requiresAdminInteraction) {
    return {
      status: 400,
      message:
        "Account recovery requires admin interaction. Please contact support.",
      nextScreen: "/auth/recovery/admin",
    };
  }

  const newRecoveryCodes = await regenerateRecoveryCodesProcessor(
    authDetails,
    payload.length,
  );

  authDetails.recoveryCodes = newRecoveryCodes.join("-");
  await authDetails.save();

  const accessTokenPayload = {
    userId: user._id.toString(),
    email: user.email,
    userRole: user.role?.roleType,
  };

  const refreshTokenPayload = {
    userId: user._id.toString(),
    userRole: user.role?.roleType,
  };

  // Otherwise, login is successful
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
    ...REFRESH_COOKIE_OPTIONS,
    maxAge: authConfig.refreshTokenExpiresIn * 1000,
  });

  return {
    status: 200,
    message: "Account recovered. Please update your authentication methods.",
    user: {
      id: user._id,
      email: user.email,
      firstName: userDetail?.firstName,
      lastName: userDetail?.lastName,
      role: user.role,
      title: userDetail?.title,
      dob: userDetail?.dob,
      phone: userDetail?.phone,
      website: userDetail?.website,
      avatar: userDetail?.avatar,
      address: userDetail?.address,
    },
    newRecoveryCodes: newRecoveryCodes,
    accessToken: accessToken,
  };
};

export const getAccountRecoveryCodesService = async (
  length: number,
  session: Session<ExtendedSession>,
): Promise<ServiceResponse> => {
  const recoveryCodes = Array.from(
    { length: length },
    () => crypto.randomBytes(2).toString("hex").toUpperCase(), // 4-character hex code
  );

  const hyphenatedRecoveryCodes = recoveryCodes.join("-");

  session.set("secrets", {
    ...session.get("secrets"),
    recoveryCodes: hyphenatedRecoveryCodes,
  });

  return {
    status: 200,
    message: "Recovery codes has been passed for upcoming transaction",
    recoveryCodes: recoveryCodes,
  };
};

export const signupService = async (
  payload: ValidateSignupPayload,
  session: Session<ExtendedSession>,
  c: Context,
): Promise<ServiceResponse> => {
  const mongoSession = await mongoose.startSession();
  mongoSession.startTransaction();
  try {
    const existingUser = await User.findOne({ email: payload.email }).session(
      mongoSession,
    );

    // Already fully registered → Block signup
    if (existingUser) {
      return {
        status: 400,
        message: "User already exists",
      };
    }

    const role = await Role.findOne({ roleType: baseRoleTypes.USER }).session(
      mongoSession,
    );

    if (!role) {
      return {
        status: 400,
        message: "Role document not found.",
      };
    }

    // User setup (either create new or update existing)
    const user = new User({
      email: payload.email,
      role: role._id,
    });

    await user.save({ session: mongoSession });

    if (!user) {
      return {
        status: 400,
        message: "Error creating user",
      };
    }

    const roleType = role.roleType;

    const userDetails = new UserDetails({
      user: user._id,
      firstName: payload.firstName,
      lastName: payload.lastName,
      title: payload.title,
      dob: payload.dob,
    });

    await userDetails.save({ session: mongoSession });

    const recoveryCodes = session.get("secrets")?.recoveryCodes;

    const authDetails = new AuthDetails({
      user: user._id,
      recoveryCodes: recoveryCodes,
    });

    if (!authDetails || !userDetails) {
      return {
        status: 400,
        message: "Error creating user and auth details",
      };
    }

    if (payload.password) {
      const passwordDetails = new Password({
        hash: payload.password,
      });
      await passwordDetails.save({ session: mongoSession });

      authDetails.password = passwordDetails._id as unknown as Types.ObjectId;
      authDetails.authMethods.push(AuthMethod.PASSWORD);
    } else if (payload.passkeyResponse) {
      const expectedChallenge = session.get("secrets")?.passkeyChallenge;
      if (!expectedChallenge) {
        return { status: 400, message: "session expired" };
      }
      const passkeyVerification = await verifyRegistrationResponse({
        response: payload.passkeyResponse,
        expectedChallenge: expectedChallenge,
        expectedOrigin: process.env.FRONTEND_BASE_URL!,
        expectedRPID: process.env.RPID!,
      });

      if (!passkeyVerification.verified)
        throw new Error("Passkey verification failed");

      const passkeyDetails = new Passkey({
        credentialId: passkeyVerification.registrationInfo?.credential.id,
        publicKey: passkeyVerification.registrationInfo?.credential.publicKey,
        transports: payload.passkeyResponse.response.transports,
      });

      await passkeyDetails.save({ session: mongoSession });

      authDetails.passkeys.push(
        passkeyDetails._id as unknown as Types.ObjectId,
      );
      authDetails.authMethods.push(AuthMethod.PASSKEYS);
    }

    await authDetails.save({ session: mongoSession });

    // Sends the user data and tokens to signin.
    const accessTokenPayload = {
      userId: user._id?.toString(),
      email: user.email,
      userRole: roleType,
    };

    const refreshTokenPayload = {
      userId: user._id?.toString(),
      userRole: roleType,
    };

    // Otherwise, login is successful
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
      ...REFRESH_COOKIE_OPTIONS,
      maxAge: authConfig.refreshTokenExpiresIn * 1000,
    });

    await mongoSession.commitTransaction();

    return {
      status: 200,
      message: "User created successfully",
      user: {
        id: user._id,
        email: user.email,
        firstName: userDetails?.firstName,
        lastName: userDetails?.lastName,
        role: user.role,
        title: userDetails?.title,
        dob: userDetails?.dob,
      },
      accessToken: accessToken,
    };
  } catch (error) {
    await mongoSession.abortTransaction();
    throw error;
  } finally {
    await mongoSession.endSession();
  }
};

/**
 * To initialize OTP for account activation
 *
 * @async
 * @param {string} email
 * @param {Request} req
 * @returns {Promise<ServiceResponse>}
 */
export const initiateOtpService = async (
  email: string,
  session: Session<ExtendedSession>,
): Promise<ServiceResponse> => {
  const secret = speakeasy.generateSecret({ length: 20 });

  session.set("email", email);
  session.set("firstFactorAttempts", 0);
  session.set("secondFactorAttempts", 0);
  session.set("secrets", { emailOtp: secret.base32 });

  await EmailOtp.findOneAndDelete({ email });

  const emailOtpRecord = new EmailOtp({
    email,
    secret: secret.base32,
  });
  await emailOtpRecord.save();

  const emailOtpId = emailOtpRecord._id.toString();
  
  TaskUtils.scheduleTask(
    process.env.QUEUE_NAME as string,
    "send-otp-email",
    {
      emailOtp: emailOtpId,
    },
    {
      taskId: `otp-email:${emailOtpId}`,
    },
  );

  return {
    status: 200,
    message: "OTP sent to email",
  };
};

/**
 * To verify OTP for account activation
 *
 * @async
 * @param {string} otp
 * @param {Request} req
 * @returns {Promise<ServiceResponse>}
 */
export const verifyOtpService = async (
  otp: string,
  session: Session<ExtendedSession>,
): Promise<ServiceResponse> => {
  const emailOtp = session.get("secrets")?.emailOtp;
  if (!emailOtp) {
    return {
      status: 400,
      message: "Session expired. Please try again.",
    };
  }

  const isValid = speakeasy.totp.verify({
    secret: emailOtp,
    encoding: "base32",
    token: otp,
    window: 1,
    step: 600,
  });

  const isProductionEnvironment = process.env.NODE_ENV == "production";
  const isTestOtpValid =
    !isProductionEnvironment && otp == process.env.TEST_OTP;

  if (!isValid && !isTestOtpValid) {
    return {
      status: 400,
      message: "Invalid OTP. Please try again.",
    };
  }

  return {
    status: 200,
    message: "OTP verified successfully",
  };
};

/**
 * Handles the forgot password process by sending a reset password email.
 * @param {string} email - The email address of the user who forgot their password.
 * @returns {Promise<Object>} The result of the forgot password process.
 */
export const forgotPasswordService = async (
  email: string,
  session: Session<ExtendedSession>,
): Promise<ServiceResponse> => {
  // Find the user by email
  const user = await User.findOne({ email });
  const userDetail = await UserDetails.findOne({ user: user?._id });

  // If user doesn't exist, return an error response
  if (!user) {
    return {
      status: 400,
      message: "Invalid email or password",
    };
  }

  // Remove any existing reset password records for the user
  await ResetPassword.findOneAndDelete({ user: user?._id });

  // Create a new reset password record
  const createData = new ResetPassword({
    user: user?._id,
    email: email,
  });

  // Save the reset password record
  await createData.save();

  // Prepare data for email templates
  const emailSubject = "Passwort vergessen";
  const greetingName =
    userDetail?.firstName && userDetail?.lastName
      ? `${userDetail.firstName} ${userDetail.lastName}`
      : "";

  const resetLink = `${
    process.env.LIVE_LINK || ""
  }auth/recovery/password/${createData?._id}`;

  const queueName = "main";

  TaskUtils.scheduleTask(
    queueName,
    "send-forgot-password-email",
    {
      email,
      greetingName,
      resetLink,
      subject: emailSubject,
      signoff: "Ihr Systemica Team",
      footer: "Systemica - Systemisch Erleben",
    },
    {
      taskId: `forgot-password:${createData?._id}`,
    },
  );

  if (session) {
    session.deleteSession();
  }

  return {
    status: 200,
    message: "Password reset successful",
  };
};

/**
 * Handles the reset password process by updating the user's password.
 * @param {string} id - The ID of the reset password record.
 * @param {string} newPassword - The new password to set for the user.
 * @returns {Promise<Object>} The result of the reset password process.
 */
export const resetPasswordService = async (
  payload: ValidateResetPasswordPayload,
): Promise<ServiceResponse> => {
  const mongoSession = await mongoose.startSession();
  mongoSession.startTransaction();
  try {
    // Find the reset password record by ID
    const resetPassword = await ResetPassword.findById(payload.id);

    // If reset password record exists, proceed with password reset
    if (resetPassword) {
      // Check if the reset password link is older than 30 minutes
      const thirtyMinutes = 30 * 60 * 1000; // 30 minutes in milliseconds
      const now = Date.now();
      const createdAt = new Date(resetPassword.createdAt).getTime();

      // If link is expired, return an error response
      if (now - createdAt > thirtyMinutes) {
        return {
          status: 400,
          message: "Link expired",
        };
      }

      // Find the user associated with the reset password record
      const user = await User.findOne({ _id: resetPassword?.user });

      // If user doesn't exist, return an error response
      if (!user) {
        return {
          status: 404,
          message: "User not found",
        };
      }

      const authDetails = await AuthDetails.findOne({
        user: user._id,
      });

      if (!authDetails) {
        return {
          status: 400,
          message: "Data not found",
        };
      }

      const passwordDetails = await Password.findOne({
        _id: authDetails.password,
      });

      if (!passwordDetails) {
        return {
          status: 400,
          message: "Data not found",
        };
      }

      passwordDetails.hash = payload.newPassword;

      await passwordDetails.save();

      // Delete the reset password record after successful password reset
      await ResetPassword.deleteOne({ _id: payload.id });

      await mongoSession.commitTransaction();
      await mongoSession.endSession();

      const userDetail = await UserDetails.findOne({ user: user._id });

      // Prepare data for email templates
      const emailSubject = "Passwort zurücksetzen";
      const greetingName =
        userDetail?.firstName && userDetail?.lastName
          ? `${userDetail.firstName} ${userDetail.lastName}`
          : "";

      const { html, text } = await renderEmailTemplateProcessor(
        "passwordReset",
        {
          salutation: greetingName ? `Hallo ${greetingName}` : "Hallo",
          body: {},
          signoff: "Ihr Systemica Team",
          footer: "Systemica - Systemisch Erleben",
        },
      );

      await sendEmail({
        to: resetPassword?.email as string,
        subject: emailSubject,
        html,
        text,
      });

      return {
        status: 200,
        message: "Password updated successfully",
      };
    } else {
      // If reset password record doesn't exist, return an error response
      return {
        status: 404,
        message: "Link not valid",
      };
    }
  } catch (error) {
    await mongoSession.abortTransaction();
    await mongoSession.endSession();
    // Return an error response if any exception occurs
    throw error;
  }
};

/**
 * Disables 2FA for a user.
 * @param {string} id - The user ID.
 * @param {string} otp - The one-time password for 2FA verification.
 * @returns {Promise<Object>} The result of the 2FA disable operation.
 */
export const disable2FAService = async (
  payload: ValidateDisable2FAPayload,
  c: Context,
): Promise<ServiceResponse> => {
  // Check if the user already exists
  const userData = await User.findOne({ _id: payload.id })
    .populate<{ role: Role }>({ path: "role", select: "-__v" })
    .select("-__v");

  if (!userData) {
    return {
      status: 404,
      message: "User not found",
    };
  }

  const userDetail = await UserDetails.findOne({ user: payload.id });
  const authDetails = await AuthDetails.findOne({ user: payload.id }).populate([
    "passkeys",
    "totp",
  ]);

  if (!userDetail) {
    return {
      status: 400,
      message: "User details not found",
    };
  }
  if (!authDetails) {
    return {
      status: 400,
      message: "Auth details not found",
    };
  }
  const totpDetails = await Totp.findOne({ _id: authDetails.totp });

  if (!totpDetails) {
    return {
      status: 400,
      message: "TOTP details not found",
    };
  }

  // Verify the OTP with recovery code
  const codes = authDetails?.recoveryCodes;
  const codeExists = codes.includes(payload.otp);

  // Verify the OTP
  const isValidOTP = await validateTotpProcessor({
    secret: totpDetails.secret,
    token: payload.otp,
  });

  if (codeExists || isValidOTP) {
    // Delete the TOTP record completely for security
    await Totp.deleteOne({ _id: authDetails.totp });

    // Update auth details to disable 2FA
    await AuthDetails.updateOne(
      { _id: authDetails._id },
      {
        $set: {
          tfaEnabled: false,
          authMethods: authDetails.authMethods.filter(
            (method) => method !== AuthMethod.TOTP,
          ),
          authDetailsUpdatedAt: new Date(),
        },
        $unset: { totp: "" }, // Remove the TOTP reference
      },
    );
  } else {
    return {
      status: 400,
      message: "Invalid OTP",
    };
  }

  // Generate a JWT token
  const accessTokenPayload = {
    userId: userData._id.toString(),
    email: userData.email,
    userRole: userData.role?.roleType,
  };
  const refreshTokenPayload = {
    userId: userData._id.toString(),
    userRole: userData.role?.roleType,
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
    ...REFRESH_COOKIE_OPTIONS,
    maxAge: authConfig?.refreshTokenExpiresIn * 1000,
  });

  const { ...userDetailObject } = userDetail.toObject();

  // Log in successful
  const data = Object.assign({}, userData.toObject(), userDetailObject, {
    accessToken,
  });

  return {
    status: 200,
    message: "2FA disabled successfully",
    data: data,
  };
};

/**
 * Updates a user's authentication preference order.
 *
 * @param {string} userId - The user's unique identifier.
 * @param {("password" | "totp" | "passkeys")[]} authOrder - An array of authentication methods in the desired order.
 * @returns {Promise<Object>} - The result of the update operation, including status and message.
 *
 * @throws {Error} - Throws an error if the user does not exist.
 */
export const updateAuthPreferenceService = async (
  payload: ValidateUpdateAuthPreferencePayload,
): Promise<ServiceResponse> => {
  const authDetails = await AuthDetails.findOne({ user: payload.userId });

  if (!authDetails) {
    return {
      status: 400,
      message: "Data not found",
    };
  }

  authDetails.authMethods = payload.authOrder as unknown as AuthMethod[];
  await authDetails.save();

  return {
    status: 200,
    message: "Authentication preferences updated",
  };
};

export const refreshAccessTokenService = async (
  session: Session<ExtendedSession>,
  c: Context,
): Promise<ServiceResponse> => {
  const refreshTokenCookie = getCookie(c, "refreshToken");
  if (!refreshTokenCookie) {
    return {
      status: 401,
      message: "Invalid refresh token",
    };
  }
  const payload = await authConfig.verifyToken(
    refreshTokenCookie,
    authConfig.algorithm,
  );

  if (!payload) {
    return {
      status: 401,
      message: "Invalid refresh token",
    };
  }

  const currentTimestamp = Math.floor(Date.now() / 1000);
  const refreshIssuedAt = payload.iat || 0;

  const refreshThreshold = authConfig?.refreshTokenExpiresIn * (2 / 3);

  const shouldRefresh = currentTimestamp - refreshIssuedAt >= refreshThreshold;

  let newRefreshToken: string = refreshTokenCookie;
  if (shouldRefresh) {
    newRefreshToken = await authConfig.createToken(
      {
        jwtPayload: {
          userId: payload.userId.toString(),
          email: payload.email,
          userRole: payload.userRole,
        },
      },
      authConfig.algorithm,
      authConfig?.refreshTokenExpiresIn,
    );
  }

  setCookie(c, "refreshToken", newRefreshToken, {
    ...REFRESH_COOKIE_OPTIONS,
    maxAge: authConfig?.refreshTokenExpiresIn * 1000,
  });

  const user = await User.findOne({ _id: payload.userId }).populate<{
    role: Role;
  }>({ path: "role", select: "" });

  if (!user) {
    return {
      status: 401,
      message:
        "User's critical info is updated since the refresh token is issued. Please re-authenticate.",
    };
  }
  const userDetail = await UserDetails.findOne({ user: user._id }).populate(
    "avatar",
  );

  const accessToken = await authConfig.createToken(
    { jwtPayload: payload },
    authConfig.algorithm,
    authConfig.accessTokenExpiresIn,
  );

  return {
    status: 200,
    message: "Access token refreshed successfully",
    accessToken,
    user: {
      id: user._id,
      email: user.email,
      firstName: userDetail?.firstName,
      lastName: userDetail?.lastName,
      role: user.role,
      title: userDetail?.title,
      dob: userDetail?.dob,
      phone: userDetail?.phone,
      website: userDetail?.website,
      avatar: userDetail?.avatar,
      address: userDetail?.address,
    },
  };
};

export const changeCurrentAuthMethodService = async (
  session: Session<ExtendedSession>,
): Promise<ServiceResponse> => {
  const sessionAuthMethods = session.get("authMethods");

  if (!sessionAuthMethods) {
    return {
      status: 400,
      message: "Session expired. Please try again.",
    };
  }

  const { methods, current } = sessionAuthMethods;
  const total = methods.length;
  const currentIndex = methods.findIndex((method) => method.name === current);
  for (let offset = 1; offset <= total; offset++) {
    const nextIndex = (currentIndex + offset) % total;
    const nextMethod = methods[nextIndex];
    if (!nextMethod?.isCompleted) {
      sessionAuthMethods.current = nextMethod?.name ?? "";
      session.set("authMethods", sessionAuthMethods);
      return {
        status: 200,
        message: "Authentication method changed successfully.",
        authMethods: sessionAuthMethods,
      };
    }
  }

  return {
    status: 400,
    message: "No more authentication methods available.",
  };
};

export const logoutService = async (
  session: Session<ExtendedSession>,
  c: Context,
): Promise<ServiceResponse> => {
  // Clear the refresh token cookie
  deleteCookie(c, "refreshToken");

  // Clear the session
  session.deleteSession();

  return {
    status: 200,
    message: "Successfully logged out",
  };
};
