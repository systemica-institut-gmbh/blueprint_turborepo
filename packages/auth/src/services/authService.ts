import { Types } from "mongoose";
import { mongoose } from "@repo/shared/db/databaseConfig";
import { workerNames } from "@repo/shared/constants/workerNames";
import {
  type AuthenticationResponseJSON,
  type RegistrationResponseJSON,
  verifyRegistrationResponse,
} from "@simplewebauthn/server";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import speakeasy from "speakeasy";
import type { Session } from "hono-sessions";

import { ResetPassword } from "../models/resetPassword";
import { UserDetail } from "@repo/users/models/userDetail";
import { User } from "@repo/users/models/user";
import { Role } from "../models/role";
import { AuthMethod, AuthDetail } from "../models/authDetail";
import { Password } from "../models/password";
import { Passkey } from "../models/passkey";

import { validateTotp } from "../processors/totp/validateTotpProcessor";
import { renderEmailTemplateProcessor } from "@repo/shared/processors/email/renderEmailTemplateProcessor";
import { sendEmailProcessor } from "@repo/shared/processors/email/sendEmailProcessor";
import { verifyPasskeyResponseProcessor } from "../processors/passkey/verifyPasskeyResponseProcessor";
import { validateRecoveryPhraseProcessor } from "../processors/recovery/validateRecoveryPhraseProcessor";
import { regenerateRecoveryCodesProcessor } from "../processors/recovery/regenerateRecoveryCodesProcessor";
import { verifyGoogleIdToken } from "../processors/google/verifyIdTokenProcessor";
import { getGoogleUserProfile } from "../processors/google/getUserProfileProcessor";
import { getGoogleAuthClient } from "../processors/google/getOAuthClientProcessor";

import { createTransporter } from "@repo/shared/processors/email/createTransporter";
import { type ServiceResponse } from "@repo/shared/interfaces/http/responseInterface";
import { Totp } from "../models/totp";
import { baseRoleTypes } from "@repo/shared/constants/roles";
import { bullMQ } from "@repo/shared/config/bullMq/bullMQConfig";

import { getConfig } from "../configs/auth/authConfig";
import { Asset } from "@repo/assets/models/asset";
import { generateJobId } from "@repo/shared/utils/worker/generateJobId";

import { type CookieOptions } from "hono/utils/cookie";
import type { ValidateSignupPayload } from "../schemas/authSchema";
import type { ExtendedSession } from "@repo/shared/interfaces/http/session";
import type { Context } from "hono";
import { setCookie } from "hono/cookie";

const REFRESH_COOKIE_OPTIONS: CookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "strict",
  path: "/",
};

const { email: emailQueue } = workerNames;
const authConfig = getConfig();

/**
 * 1st Screen: Email submission.
 *
 * @async
 * @param {Request} req
 * @param {string} email
 * @returns {ServiceResponse}
 */
export const emailSigninService = async (
  email: string,
  session: any
): Promise<ServiceResponse> => {
  try {
    const user = await User.findOne({ email });
    if (!user) {
      return {
        status: 200,
        message: "User not found.",
        nextScreen: "/auth/signup/email",
      };
    }

    const authDetail = await AuthDetail.findOne({ user: user._id });

    if (!authDetail) {
      return {
        status: 400,
        message: "User found but no auth detail found.",
      };
    }

    const authMethods = {
      current: authDetail.authMethods[0],
      methods: authDetail.authMethods.map((method) => ({
        name: method,
        isCompleted: false,
      })),
    };

    // TODO: update session
    if (
      !session.authMethods ||
      JSON.stringify(authMethods) !== JSON.stringify(session.authMethods)
    ) {
      session.email = session.email || email;
      session.firstFactorAttempts = session.firstFactorAttempts || 0;
      session.secondFactorAttempts = session.secondFactorAttempts || 0;
      session.authMethods = session.authMethods || authMethods;
      session.save();
    }

    return {
      status: 200,
      message: "User found, moving to the first factor for signing in",
      authMethods: authMethods,
      nextScreen: "/auth/signin/first-factor",
    };
  } catch (error) {
    throw error;
  }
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
 *   }} authFactorData
 * @returns {Promise<ServiceResponse>}
 */
export const firstFactorSigninService = async (
  authFactorData: {
    password?: string;
    totp?: string;
    passkeyResponse?: AuthenticationResponseJSON;
  },
  session: any
): Promise<ServiceResponse> => {
  try {
    if (!session.email || !session.authMethods) {
      return {
        status: 400,
        message: "Session expired. Please try again.",
      };
    }

    const user = await User.findOne({ email: session.email }).populate<{
      role: Role;
    }>([{ path: "role" }]);

    if (!user) {
      return {
        status: 400,
        message: "User not found.",
        nextScreen: "/auth/signup/",
      };
    }
    const userDetail = await UserDetail.findOne({ user: user._id }).populate<{
      avatar: Asset;
    }>([{ path: "avatar" }]);

    const firstFactorAttempts = session.firstFactorAttempts || 0;

    const authDetail = await AuthDetail.findOne({
      user: user._id,
    }).populate<{
      password: Password;
      totp: Totp;
      passkeys: Passkey[];
    }>([{ path: "password" }, { path: "totp" }, { path: "passkeys" }]);

    if (!authDetail) {
      return {
        status: 400,
        message: "User found but user's auth details not found.",
      };
    }

    let isValid = false;
    let recoveryOption = null;

    const { current } = session.authMethods;
    if (firstFactorAttempts < 3) {
      if (authFactorData.password && current === "password") {
        await authDetail.populate("password");
        recoveryOption = authDetail.password?.recoveryOption;
        const isPasswordValid = await bcrypt.compare(
          authFactorData.password,
          authDetail.password?.hash
        );
        if (isPasswordValid) {
          isValid = true;
        }
      } else if (authFactorData.totp && current === "totp") {
        await authDetail.populate("totp");
        recoveryOption = authDetail.totp?.recoveryOption;
        const isTOTPValid = validateTotp({
          secret: authDetail.totp?.secret,
          token: authFactorData.totp,
        });
        if (isTOTPValid) {
          isValid = true;
        }
      } else if (authFactorData.passkeyResponse && current === "passkeys") {
        await authDetail.populate("passkeys");
        const passkeyDetails = await Passkey.find({
          _id: authDetail.passkeys,
        });

        if (!passkeyDetails) {
          return {
            status: 400,
            message: "Data not found",
          };
        }
        const isPasskeyValid = await verifyPasskeyResponseProcessor(
          passkeyDetails,
          authFactorData.passkeyResponse,
          session.secrets?.passkeyChallenge ?? ""
        );
        if (isPasskeyValid) {
          // Clear the passkeyChallenge from session after successful verification
          if (session.secrets) {
            delete session.secrets.passkeyChallenge;
            session.save();
          }
          isValid = true;
        }
      }
    }

    if (!isValid) {
      session.firstFactorAttempts = (session.firstFactorAttempts || 0) + 1;
      session.save();
      const attempts = session.firstFactorAttempts || 0;

      if (attempts >= 7) {
        return {
          status: 429,
          message:
            "Too many failed attempts. Please use your recovery phrase to reset your account.",
          nextScreen: "/auth/recovery",
        };
      }

      if (attempts >= 3) {
        const nextMethod = session.authMethods.methods.find(
          (method: { isCompleted: boolean }) => !method.isCompleted
        );

        if (nextMethod) {
          session.authMethods.current = nextMethod.name;
          session.save();

          return {
            status: 403,
            message:
              "Multiple failed attempts. Would you like to reset using an alternate method?",
            authMethods: session.authMethods,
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

    session.authMethods.methods.find(
      (method: { name: string; isCompleted: boolean }) => {
        if (method.name === session.authMethods?.current) {
          method.isCompleted = true;
        }
      }
    );

    session.save();

    if (session.authMethods.methods.length > 1) {
      const completedMethods = session.authMethods.methods.filter(
        (method) => method.isCompleted
      );

      if (completedMethods.length < 2) {
        const nextMethod = session.authMethods.methods.find(
          (method: { isCompleted: boolean }) => !method.isCompleted
        );

        if (nextMethod) {
          session.authMethods.current = nextMethod.name;
          session.save();

          return {
            status: 200,
            message:
              "First factor verified. Proceeding to second factor authentication.",
            authMethods: session.authMethods,
            nextScreen: "/auth/signin/second-factor",
          };
        }
      }
      const nextMethod = session.authMethods.methods.find(
        (method: { isCompleted: boolean }) => !method.isCompleted
      );
      if (nextMethod) {
        session.authMethods.current = nextMethod.name;
        session.save();

        return {
          status: 200,
          message:
            "First factor verified. Proceeding to second factor authentication.",
          authMethods: session.authMethods,
          nextScreen: "/auth/signin/second-factor",
        };
      }
    }

    const accessTokenPayload = {
      userId: user._id,
      email: user.email,
      userRole: user.role,
    };

    const refreshTokenPayload = {
      userId: user._id,
    };

    // Otherwise, login is successful
    const accessToken = await authConfig.createToken(
      accessTokenPayload,
      authConfig.algorithm,
      authConfig.accessTokenExpiresIn
    );

    const refreshToken = await authConfig.createToken(
      refreshTokenPayload,
      authConfig.algorithm,
      authConfig.refreshTokenExpiresIn
    );

    res?.cookie("refreshToken", refreshToken, {
      ...REFRESH_COOKIE_OPTIONS,
      maxAge: authConfig.refreshTokenExpiresIn * 1000,
    });

    return {
      status: 200,
      message: "Success",
      user: {
        id: user._id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
        title: userDetail?.title,
        dob: userDetail?.dob,
        avatar: userDetail?.avatar,
        address: userDetail?.address,
        website: userDetail?.website,
        contactNumber: userDetail?.contactNumber,
      },
      accessToken,
    };
  } catch (error) {
    throw error;
  }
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
  authFactorData: {
    password?: string;
    totp?: string;
    passkeyResponse?: AuthenticationResponseJSON;
  },
  session: any
): Promise<ServiceResponse> => {
  try {
    if (!session.email || !session.authMethods) {
      return {
        status: 400,
        message: "Session expired. Please try again.",
      };
    }

    const user = await User.findOne({ email: session.email });
    if (!user) {
      return {
        status: 400,
        message: "User not found.",
        nextScreen: "/auth/signup/",
      };
    }
    const userDetail = await UserDetail.findOne({ user: user._id }).populate(
      "avatar"
    );

    const secondFactorAttempts = session.secondFactorAttempts || 0;

    const authDetail = await AuthDetail.findOne({
      user: user._id,
    }).populate<{
      password: Password;
      totp: Totp;
      passkeys: Passkey[];
    }>([{ path: "password" }, { path: "totp" }, { path: "passkeys" }]);
    if (!authDetail) {
      return {
        status: 400,
        message: "Data not found",
      };
    }

    let isValid = false;
    let recoveryOption = null;
    const { current } = req.session.authMethods;
    if (secondFactorAttempts < 3) {
      if (authFactorData.password && current === "password") {
        await authDetail.populate("password");
        recoveryOption = (authDetail.password as unknown as IPassword)
          .recoveryOption;
        const isPasswordValid = await bcrypt.compare(
          authFactorData.password,
          (authDetail.password as unknown as IPassword).hash
        );
        if (isPasswordValid) {
          isValid = true;
        }
      } else if (authFactorData.totp && current === "totp") {
        authDetail.populate("totp");
        recoveryOption = (authDetail.totp as unknown as ITotp).recoveryOption;
        const isTOTPValid = validateTotp({
          secret: (authDetail.totp as unknown as ITotp).secret,
          token: authFactorData.totp,
        });
        if (!isTOTPValid) {
          isValid = false;
        }
      } else if (authFactorData.passkeyResponse && current === "passkeys") {
        const passkeyDetails = await Passkey.find({
          _id: { $in: authDetail.passkeys },
        });

        if (!passkeyDetails?.length) {
          return {
            status: 400,
            message: themeMessages.DataNotFound,
          };
        }
        const isPasskeyValid = await verifyPasskeyResponseProcessor(
          authDetail,
          passkeyDetails,
          authFactorData.passkeyResponse,
          req.session.secrets?.passkeyChallenge ?? ""
        );
        if (isPasskeyValid) {
          // Clear the passkeyChallenge from session after successful verification
          if (req.session.secrets) {
            delete req.session.secrets.passkeyChallenge;
            req.session.save();
          }
          isValid = true;
        }
      }
    }

    if (!isValid) {
      req.session.secondFactorAttempts =
        (req.session.secondFactorAttempts || 0) + 1;
      req.session.save();
      const attempts = req.session.secondFactorAttempts || 0;

      if (attempts >= 7) {
        return {
          status: 429,
          message:
            "Too many failed attempts. Please use your recovery phrase to reset your account.",
          nextScreen: "/auth/recovery",
        };
      }

      if (attempts >= 3) {
        const nextMethod = req.session.authMethods.methods.find(
          (method) => !method.isCompleted
        );

        if (nextMethod) {
          req.session.authMethods.current = nextMethod.name;
          req.session.save();

          return {
            status: 403,
            message:
              "Multiple failed attempts. Would you like to reset using an alternate method?",
            authMethods: req.session.authMethods,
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

    // Otherwise, login is successful
    const accessTokenPayload = {
      userId: user._id,
      email: user.email,
      userRole: user.userRole,
    };

    const refreshTokenPayload = {
      userId: user._id,
    };

    // Otherwise, login is successful
    const accessToken = await authConfig.createToken(
      accessTokenPayload,
      authConfig.algorithm,
      authConfig.accessTokenExpiresIn
    );

    const refreshToken = await authConfig.createToken(
      refreshTokenPayload,
      authConfig.algorithm,
      authConfig.refreshTokenExpiresIn
    );

    res?.cookie("refreshToken", refreshToken, {
      ...REFRESH_COOKIE_OPTIONS,
      maxAge: authConfig.refreshTokenExpiresIn * 1000,
    });

    return {
      status: 200,
      message: themeMessages.Success,
      user: {
        id: user._id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        title: userDetail?.title,
        dob: userDetail?.dob,
        avatar: userDetail?.avatar,
        address: userDetail?.address,
        website: userDetail?.website,
        contactNumber: userDetail?.contactNumber,
      },
      accessToken: accessToken,
    };
  } catch (error) {
    throw error;
  }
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
  recoveryCodes: string,
  length: number,
  req: Request,
  res: Response
): Promise<ServiceResponse> => {
  try {
    if (!req.session.email || !req.session.authMethods) {
      return {
        status: 400,
        message: "Session expired. Please try again.",
      };
    }

    const user = await User.findOne({ email: req.session.email });
    if (!user) {
      return {
        status: 400,
        message: themeMessages.UserNotExist,
      };
    }

    const userDetail = await UserDetail.findOne({ user: user._id }).populate(
      "avatar"
    );

    const authDetail = await AuthDetail.findOne({ user: user._id });
    if (!authDetail) {
      return {
        status: 400,
        message: themeMessages.DataNotFound,
      };
    }

    const isValid = await validateRecoveryPhraseProcessor(
      authDetail,
      recoveryCodes
    );

    if (!isValid) {
      return {
        status: 400,
        message: "Invalid recovery phrase. Please try again.",
      };
    }

    if (authDetail?.requiresAdminInteraction) {
      return {
        status: 400,
        message:
          "Account recovery requires admin interaction. Please contact support.",
        nextScreen: "/auth/recovery/admin",
      };
    }

    const newRecoveryCodes = await regenerateRecoveryCodesProcessor(
      authDetail,
      length
    );

    authDetail.recoveryCodes = newRecoveryCodes.join("-");
    await authDetail.save();

    // Otherwise, login is successful
    const accessTokenPayload = {
      userId: user._id,
      email: user.email,
      userRole: user.userRole,
    };

    const refreshTokenPayload = {
      userId: user._id,
    };

    // Otherwise, login is successful
    const accessToken = await authConfig.createToken(
      accessTokenPayload,
      authConfig.algorithm,
      authConfig.accessTokenExpiresIn
    );

    const refreshToken = await authConfig.createToken(
      refreshTokenPayload,
      authConfig.algorithm,
      authConfig.refreshTokenExpiresIn
    );

    res?.cookie("refreshToken", refreshToken, {
      ...REFRESH_COOKIE_OPTIONS,
      maxAge: authConfig.refreshTokenExpiresIn * 1000,
    });

    return {
      status: 200,
      message: "Account recovered. Please update your authentication methods.",
      user: {
        id: user._id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        title: userDetail?.title,
        dob: userDetail?.dob,
        contactNumber: userDetail?.contactNumber,
        website: userDetail?.website,
        avatar: userDetail?.avatar,
        address: userDetail?.address,
      },
      newRecoveryCodes: newRecoveryCodes,
      accessToken: accessToken,
    };
  } catch (error) {
    throw error;
  }
};

export const getAccountRecoveryCodesService = async (
  length: number,
  req: Request
): Promise<ServiceResponse> => {
  try {
    const recoveryCodes = Array.from(
      { length: length },
      () => crypto.randomBytes(2).toString("hex").toUpperCase() // 4-character hex code
    );

    const hyphenatedRecoveryCodes = recoveryCodes.join("-");

    req.session.secrets = req.session.secrets || {};
    req.session.secrets.recoveryCodes = hyphenatedRecoveryCodes;
    req.session.save();

    return {
      status: 200,
      message: "Recovery codes has been passed for upcoming transaction",
      recoveryCodes: recoveryCodes,
    };
  } catch (error) {
    throw error;
  }
};

export const signupService = async (
  payload: ValidateSignupPayload,
  session: Session<ExtendedSession>,
  c: Context
): Promise<ServiceResponse> => {
  const mongoSession = await mongoose.startSession();
  mongoSession.startTransaction();
  try {
    const existingUser = await User.findOne({ email: payload.email }).session(
      mongoSession
    );

    // Already fully registered → Block signup
    if (existingUser) {
      return {
        status: 400,
        message: "User already exists",
      };
    }

    const role = await Role.findOne({ roleType: baseRoleTypes.USER }).session(
      mongoSession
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
      firstName: payload.firstName,
      lastName: payload.lastName,
      role: role?._id,
    });

    await user.save({ session: mongoSession });

    if (!user) {
      return {
        status: 400,
        message: "Error creating user",
      };
    }

    const userId = user._id;

    const userDetail = new UserDetail({
      user: userId,
      title: payload.title,
      dob: payload.dob,
    });

    await userDetail.save({ session: mongoSession });

    const recoveryCodes = session.get("secrets")?.recoveryCodes;

    const authDetail = new AuthDetail({
      user: user._id,
      recoveryCodes: recoveryCodes,
    });

    if (!authDetail || !userDetail) {
      return {
        status: 400,
        message: "Error creating user and auth details",
      };
    }

    if (session.get("authFlow") === "google") {
      authDetail.authMethods.push(AuthMethod.GOOGLE);
    }
    if (payload.password) {
      const passwordDetails = new Password({
        hash: payload.password,
      });
      await passwordDetails.save({ session: mongoSession });

      authDetail.password = passwordDetails._id as unknown as Types.ObjectId;
      authDetail.authMethods.push(AuthMethod.PASSWORD);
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

      authDetail.passkeys.push(passkeyDetails._id as unknown as Types.ObjectId);
      authDetail.authMethods.push(AuthMethod.PASSKEYS);
    }

    await authDetail.save({ session: mongoSession });

    // Sends the user data and tokens to signin.
    const accessTokenPayload = {
      userId: user._id,
      email: user.email,
      userRole: user.role,
    };

    const refreshTokenPayload = {
      userId: user._id,
    };

    // Otherwise, login is successful
    const accessToken = await authConfig.createToken(
      accessTokenPayload,
      authConfig.algorithm,
      authConfig.accessTokenExpiresIn
    );

    const refreshToken = await authConfig.createToken(
      refreshTokenPayload,
      authConfig.algorithm,
      authConfig.refreshTokenExpiresIn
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
        firstName: user.firstName,
        lastName: user.lastName,
        title: userDetail?.title,
        dob: userDetail?.dob,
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
  session: Session<ExtendedSession>
): Promise<ServiceResponse> => {
  try {
    const secret = speakeasy.generateSecret({ length: 20 });

    const otp = speakeasy.totp({
      secret: secret.base32,
      encoding: "base32",
      step: 600, // 10 mins
    });

    const queue = bullMQ.getQueue(emailQueue.name);
    await queue.add(
      emailQueue.jobs.sendConfirmationOtp,
      {
        email,
        otp,
      },
      {
        jobId: generateJobId(
          emailQueue.name,
          emailQueue.jobs.sendConfirmationOtp
        ),
        ...bullMQ.defaultOptions,
      }
    );

    session.set("email", email);
    session.set("firstFactorAttempts", 0);
    session.set("secondFactorAttempts", 0);
    session.set("authMethods", undefined);
    session.set("secrets", { emailOtp: secret.base32 });
    session.save();

    return {
      status: 200,
      message: "OTP sent to email",
    };
  } catch (error) {
    throw error;
  }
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
  req: Request
): Promise<ServiceResponse> => {
  try {
    if (!req.session.secrets?.emailOtp) {
      return {
        status: 400,
        message: "Session expired. Please try again.",
      };
    }

    const isValid = speakeasy.totp.verify({
      secret: req.session.secrets?.emailOtp,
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
  } catch (error) {
    throw error;
  }
};

export const googleFlowService = async (
  googleCode: string,
  req: Request,
  res: Response
): Promise<ServiceResponse> => {
  try {
    const googleAuthClient = await getGoogleAuthClient();
    const { tokens } = await googleAuthClient.getToken(googleCode);

    if (!tokens) {
      throw new ApiError(400, "Failed to exchange code for tokens.");
    }

    const { id_token, access_token } = tokens;
    if (!id_token || !access_token) {
      throw new ApiError(400, "Failed to retrieve tokens from Google.");
    }

    await verifyGoogleIdToken(googleAuthClient, id_token);
    const googleUserProfile = await getGoogleUserProfile(
      googleAuthClient,
      tokens
    );

    // get Email, First Name, Last Name and Birthdate from userProfile.
    const { email, firstName, lastName, birthDate } = googleUserProfile;

    if (!email || !firstName || !lastName || !birthDate) {
      return {
        status: 400,
        message: "Insufficient user data from Google",
      };
    }

    const user = await User.findOne({ email: email });
    if (user) {
      const userDetail = await UserDetail.findOne({
        user: user._id,
      }).populate("avatar");
      const AuthDetail = await AuthDetail.findOne({
        user: user._id,
      });

      if (!AuthDetail) {
        return {
          status: 400,
          message: "User found but no auth details available",
        };
      }

      const userAuthMethods = AuthDetail.authMethods;

      if (userAuthMethods.length === 1) {
        // Otherwise, login is successful
        const accessTokenPayload = {
          userId: user._id,
          email: user.email,
          userRole: user.userRole,
        };

        const refreshTokenPayload = {
          userId: user._id,
        };

        // Otherwise, login is successful
        const accessToken = await authConfig.createToken(
          accessTokenPayload,
          authConfig.algorithm,
          authConfig.accessTokenExpiresIn
        );

        const refreshToken = await authConfig.createToken(
          refreshTokenPayload,
          authConfig.algorithm,
          authConfig.refreshTokenExpiresIn
        );

        res?.cookie("refreshToken", refreshToken, {
          ...REFRESH_COOKIE_OPTIONS,
          maxAge: authConfig.refreshTokenExpiresIn * 1000,
        });

        return {
          status: 200,
          message: themeMessages.Success,
          user: {
            id: user._id,
            email: user.email,
            firstName: user.firstName,
            lastName: user.lastName,
            title: userDetail?.title,
            dob: userDetail?.dob,
            contactNumber: userDetail?.contactNumber,
            website: userDetail?.website,
            avatar: userDetail?.avatar,
            address: userDetail?.address,
          },
          accessToken: accessToken,
        };
      } else if (userAuthMethods.length > 1) {
        req.session.email = email;
        req.session.firstFactorAttempts = 0;
        req.session.secondFactorAttempts = 0;

        const authMethods = {
          current: AuthDetail.authMethods[1],
          methods: AuthDetail.authMethods.map((method) => ({
            name: method,
            isCompleted: method === "google",
          })),
        };

        req.session.authMethods = authMethods;

        return {
          status: 200,
          message:
            "First factor verified. Proceeding to second factor authentication.",
          authMethods: req.session.authMethods,
          nextScreen: "/auth/signin/second-factor",
        };
      }

      req.session.save();

      return {
        status: 200,
        message: "Redirecting to sign-in (first factor)",
        authMethods: req.session.authMethods,
        nextScreen: "/auth/signin/first-factor",
        user: {
          id: user._id,
          email: email,
          firstName: user.firstName,
          lastName: user.lastName,
        },
      };
    }

    req.session.authFlow = AuthMethod.GOOGLE;
    req.session.save();

    return {
      status: 200,
      message:
        "Google profile data received, complete the remaining steps for signup",
      googleUserProfile: {
        email,
        firstName,
        lastName,
        birthDate,
      },
    };
  } catch (error) {
    throw error;
  }
};

interface GoogleSignupOptions {
  scopes?: string[];
  accessType?: string;
  prompt?: string;
}

export const googleAuthRedirectService = async (
  options: GoogleSignupOptions = {}
) => {
  try {
    const defaultScopes = [
      "https://www.googleapis.com/auth/userinfo.profile",
      "https://www.googleapis.com/auth/userinfo.email",
      "https://www.googleapis.com/auth/user.birthday.read",
    ];

    const scopes = options.scopes || defaultScopes;
    const accessType = options.accessType || "offline";
    const prompt = options.prompt || "consent";
    const redirectUri = process.env.GOOGLE_REDIRECT_URI || "";

    const googleAuthClient = await getGoogleAuthClient();
    const url = googleAuthClient.generateAuthUrl({
      access_type: accessType,
      prompt: prompt,
      scope: scopes,
      redirect_uri: redirectUri,
    });

    return {
      status: 200,
      message: "Redirect to this url",
      url: url,
    };
  } catch (error) {
    throw error;
  }
};

/**
 * Handles the forgot password process by sending a reset password email.
 * @param {string} email - The email address of the user who forgot their password.
 * @returns {Promise<Object>} The result of the forgot password process.
 */
export const forgotPasswordService = async (
  email: string,
  req: Request
): Promise<Object> => {
  try {
    // Find the user by email
    const user = await User.findOne({ email });

    // If user doesn't exist, return an error response
    if (!user) {
      return {
        status: 400,
        message: themeMessages.InvalidEmailPass,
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
      user?.firstName && user?.lastName
        ? `${user?.firstName} ${user?.lastName}`
        : "";
    const greetingsData = {
      recipientGreetingName: greetingName,
    };
    const contentData: { [key: string]: string } = {
      link: `${process.env.LIVE_LINK}auth/recovery/password/${createData?._id}`,
    };
    const baseData = {
      emailSubject: emailSubject,
    };

    const emailParams = {
      to: email,
      subject: emailSubject, // Email subject
    };

    const template = {
      contentFileName: "forgotPassword",
      baseData,
      greetingsData,
      contentData,
    };

    // Call the email processors to send the email
    const transporter = createTransporter();
    const html = await renderEmailTemplateProcessor(template);
    const msgId = await sendEmailProcessor(transporter, {
      ...emailParams,
      html,
    });

    if (req.session) {
      req.session.destroy((err) => {
        if (err) {
          logger.error(`Error destroying session: ${err}`);
        }
      });
    }

    return {
      status: 200,
      message: themeMessages.PasswordResetSuccess,
    };
  } catch (error) {
    // Return an error response if any exception occurs
    throw error;
  }
};

/**
 * Handles the reset password process by updating the user's password.
 * @param {string} id - The ID of the reset password record.
 * @param {string} newPassword - The new password to set for the user.
 * @returns {Promise<Object>} The result of the reset password process.
 */
export const resetPasswordService = async (
  id: string,
  newPassword: string
): Promise<Object> => {
  const session = await mongoose.startSession();
  session.startTransaction();
  try {
    // Find the reset password record by ID
    const resetPassword = await ResetPassword.findById(id);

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
          message: themeMessages.LinkExpired,
        };
      }

      // Find the user associated with the reset password record
      const user = await User.findOne({ _id: resetPassword?.user });

      // If user doesn't exist, return an error response
      if (!user) {
        return {
          status: 404,
          message: themeMessages.UserNotExist,
        };
      }

      const authDetail = await AuthDetail.findOne({
        user: user._id,
      });

      if (!authDetail) {
        return {
          status: 400,
          message: themeMessages.DataNotFound,
        };
      }

      const passwordDetails = await Password.findOne({
        _id: authDetail.password,
      });

      if (!passwordDetails) {
        return {
          status: 400,
          message: themeMessages.DataNotFound,
        };
      }

      passwordDetails.hash = newPassword;

      await passwordDetails.save();

      // Delete the reset password record after successful password reset
      await ResetPassword.deleteOne({ _id: id });

      await session.commitTransaction();
      await session.endSession();

      // Prepare data for email templates
      const emailSubject = "Passwort zurücksetzen";
      const greetingName =
        user?.firstName && user?.lastName
          ? `${user?.firstName} ${user?.lastName}`
          : "";
      const greetingsData = {
        recipientGreetingName: greetingName,
      };
      const contentData = {};
      const baseData = {
        emailSubject: emailSubject,
      };
      const emailParams = {
        to: resetPassword?.email,
        subject: emailSubject, // Email subject
      };

      const template = {
        contentFileName: "passwordReset",
        baseData,
        greetingsData,
        contentData,
      };

      // Call the email processors to send the email
      const transporter = createTransporter();
      const html = await renderEmailTemplateProcessor(template);
      const msgId = await sendEmailProcessor(transporter, {
        ...emailParams,
        html,
      });

      return {
        status: 200,
        message: themeMessages.PasswordUpdateSuccess,
      };
    } else {
      // If reset password record doesn't exist, return an error response
      return {
        status: 404,
        message: themeMessages.LinkNotValid,
      };
    }
  } catch (error) {
    await session.abortTransaction();
    await session.endSession();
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
  id: string,
  otp: string
): Promise<Object> => {
  // Check if the user already exists
  const userData = await User.findOne({ _id: id })
    .populate("role", "-__v")
    .select("-__v");

  if (!userData) {
    return {
      status: 404,
      message: themeMessages.UserNotExist,
    };
  }

  let userDetail = await UserDetail.findOne({ user: id });
  let authDetail = await AuthDetail.findOne({ user: id }).populate([
    "passkeys",
    "totp",
  ]);

  if (!userDetail) {
    return {
      status: 400,
      message: themeMessages.DataNotFound,
    };
  }
  if (!authDetail) {
    return {
      status: 400,
      message: themeMessages.DataNotFound,
    };
  }
  const totpDetails = await Totp.findOne({ _id: authDetail.totp });

  if (!totpDetails) {
    return {
      status: 400,
      message: themeMessages.DataNotFound,
    };
  }

  // Verify the OTP with recovery code
  const codes = authDetail?.recoveryCodes;
  const codeExists = codes.includes(otp);

  // Verify the OTP
  const isValidOTP = await validateTotp({
    secret: totpDetails.secret,
    token: otp,
  });

  if (codeExists || isValidOTP) {
    // Delete the TOTP record completely for security
    await Totp.deleteOne({ _id: authDetail.totp });

    // Update auth details to disable 2FA
    await AuthDetail.updateOne(
      { _id: authDetail._id },
      {
        $set: {
          tfaEnabled: false,
          authMethods: authDetail.authMethods.filter(
            (method) => method !== AuthMethod.TOTP
          ),
          authDetailUpdatedAt: new Date(),
        },
        $unset: { totp: "" }, // Remove the TOTP reference
      }
    );
  } else {
    return {
      status: 400,
      message: themeMessages.InvalidOTP,
    };
  }

  // Generate a JWT token
  const accessTokenPayload = {
    userId: userData._id,
    email: userData.email,
    userRole: userData.userRole,
  };
  const refreshTokenPayload = {
    userId: userData._id,
  };

  const accessToken = await authConfig.createToken(
    accessTokenPayload,
    authConfig.algorithm,
    authConfig.accessTokenExpiresIn
  );

  const refreshToken = await authConfig.createToken(
    refreshTokenPayload,
    authConfig.algorithm,
    authConfig.refreshTokenExpiresIn
  );

  const { _id, user, ...userDetailObject } = userDetail.toObject();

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
 * @param {("password" | "totp" | "passkeys" | "google" | "apple")[]} authOrder - An array of authentication methods in the desired order.
 * @returns {Promise<Object>} - The result of the update operation, including status and message.
 *
 * @throws {Error} - Throws an error if the user does not exist.
 */
export const updateAuthPreferenceService = async (
  userId: string,
  authOrder: AuthMethod[]
): Promise<Object> => {
  const authDetail = await AuthDetail.findOne({ user: userId });

  if (!authDetail) {
    return {
      status: 400,
      message: themeMessages.DataNotFound,
    };
  }

  authDetail.authMethods = authOrder;
  await authDetail.save();

  return {
    status: 200,
    message: "Authentication preferences updated",
  };
};

export const refreshAccessTokenService = async (
  req: Request,
  res: Response
): Promise<ServiceResponse> => {
  try {
    const refreshToken = req.cookies.refreshToken;
    const payload = await authConfig.verifyToken(
      refreshToken,
      authConfig.algorithm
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

    const shouldRefresh =
      currentTimestamp - refreshIssuedAt >= refreshThreshold;

    let newRefreshToken = refreshToken;
    if (shouldRefresh) {
      newRefreshToken = await authConfig.createToken(
        {
          userId: payload.userId,
          email: payload.email,
          userRole: payload.userRole,
        },
        authConfig.algorithm,
        authConfig?.refreshTokenExpiresIn
      );
    }

    res.cookie("refreshToken", newRefreshToken, {
      ...REFRESH_COOKIE_OPTIONS,
      maxAge: authConfig?.refreshTokenExpiresIn * 1000,
    });

    const user = await User.findOne({ _id: payload.userId }).populate<{
      role: IRole;
    }>([{ path: "role", select: "" }]);

    if (!user) {
      return {
        status: 401,
        message:
          "User's critical info is updated since the refresh token is issued. Please re-authenticate.",
      };
    }
    const userDetail = await UserDetail.findOne({ user: user._id }).populate(
      "avatar"
    );

    const accessToken = await authConfig.createToken(
      payload,
      authConfig.algorithm,
      authConfig.accessTokenExpiresIn
    );

    return {
      status: 200,
      message: "Access token refreshed successfully",
      accessToken,
      user: {
        id: user._id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
        title: userDetail?.title,
        dob: userDetail?.dob,
        contactNumber: userDetail?.contactNumber,
        website: userDetail?.website,
        avatar: userDetail?.avatar,
        address: userDetail?.address,
      },
    };
  } catch (error) {
    throw error;
  }
};

export const changeCurrentAuthMethodService = async (
  req: Request
): Promise<ServiceResponse> => {
  try {
    const sessionAuthMethods = req.session.authMethods;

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

      if (!nextMethod.isCompleted) {
        sessionAuthMethods.current = nextMethod.name;
        req.session.authMethods = sessionAuthMethods;
        req.session.save();

        return {
          status: 200,
          message: "Authentication method changed successfully.",
          authMethods: req.session.authMethods,
        };
      }
    }

    return {
      status: 400,
      message: "No more authentication methods available.",
    };
  } catch (error) {
    throw error;
  }
};

export const logoutService = async (
  req: Request,
  res: Response
): Promise<ServiceResponse> => {
  try {
    // Clear the refresh token cookie
    res?.clearCookie("refreshToken");

    // Clear the session
    if (req.session) {
      req.session.destroy((err) => {
        if (err) {
          logger.error(`Error destroying session: ${err}`);
        }
      });
    }

    return {
      status: 200,
      message: "Successfully logged out",
    };
  } catch (error) {
    throw error;
  }
};
