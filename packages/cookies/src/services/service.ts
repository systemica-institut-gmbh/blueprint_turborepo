/* eslint-disable no-useless-catch */
import crypto from "crypto";
import type { Context } from "hono";
import type { CookieOptions } from "hono/utils/cookie";

import {
  getCookie,
  setCookie,
  deleteCookie,
  setSignedCookie,
} from "hono/cookie";

import { CookieConsent } from "../models/CookieConsent";

import { getConfig } from "../configs/cookieConfig";
import { type ServiceResponse } from "@repo/hono";
import type { CookiePayload, CookieByNamePayload } from "../schemas/schema";

const XSRF_TOKEN_MAX_AGE = 60 * 60 * 1000; // 1 hour in ms
const XSRF_SLIDING_REFRESH_THRESHOLD = 40 * 60 * 1000; // 40 minutes in ms

const cookieConfig = getConfig();

export const getCookiePolicyService = async (): Promise<ServiceResponse> => {
  try {
    const cookiePolicy = cookieConfig.cookiePolicies;

    if (!cookiePolicy) {
      return {
        status: 400,
        message: "No cookie policy found.",
      };
    }

    return {
      status: 200,
      message: "Cookie policy retrieved successfully.",
      cookiePolicy,
    };
  } catch (error) {
    throw error;
  }
};

/**
 * To set necessary cookies.
 *
 * @async
 * @param {CookieConsentInput} input
 * @param { Request } req
 * @param {Response} res
 * @returns {Promise<ServiceResponse>}
 */
export const setCookieService = async (
  payload: CookiePayload,
  c: Context,
): Promise<ServiceResponse> => {
  try {
    const now = new Date();

    // Cookie Consent to store in cookie (not full DB object)
    const cookieConsentPayload = {
      consent: {
        essential: payload.essential,
        external: payload.external,
      },
      policyVersion: payload.policyVersion,
      timestamp: now.toISOString(),
    };

    setSignedCookie(
      c,
      "cookieConsent",
      JSON.stringify(cookieConsentPayload),
      process.env.COOKIE_SECRET as string,
      {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "strict",
        maxAge: 1000 * 60 * 60 * 24 * 365, // 1 year
      },
    );

    let xsrfToken: string | null = null;
    const acceptedEssential = payload.essential?.includes("xsrf-token");

    if (acceptedEssential) {
      const previousToken = getCookie(c, "XSRF-TOKEN");
      const tokenIssuedAt = getCookie(c, "XSRF-ISSUED-AT");
      const age = tokenIssuedAt
        ? now.getTime() - new Date(tokenIssuedAt).getTime()
        : Infinity;

      if (!previousToken || age > XSRF_SLIDING_REFRESH_THRESHOLD!) {
        xsrfToken = crypto.randomBytes(32).toString("hex");

        setCookie(c, "XSRF-TOKEN", xsrfToken, {
          httpOnly: false,
          secure: process.env.NODE_ENV === "production",
          sameSite: "strict",
          maxAge: XSRF_TOKEN_MAX_AGE,
        });

        setSignedCookie(
          c,
          "XSRF-ISSUED-AT",
          now.toISOString(),
          process.env.COOKIE_SECRET as string,
          {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "strict",
            maxAge: XSRF_TOKEN_MAX_AGE,
          },
        );
      } else {
        xsrfToken = previousToken;
      }
    }

    // 💾 Save to DB if authenticated
    if (c.get("user")) {
      await CookieConsent.findOneAndUpdate(
        { _id: c.get("user")._id },
        {
          essential: payload.essential,
          external: payload.external,
          version: payload.policyVersion,
          source: payload.source || "manual",
          acceptedAt: now,
          updatedAt: now,
        },
        { upsert: true, new: true },
      );
    }

    return {
      status: 200,
      message: "Cookie preferences saved.",
      xsrfToken,
    };
  } catch (error) {
    throw error;
  }
};

export const getUserCookieConsentService = async (
  c: Context,
): Promise<ServiceResponse> => {
  try {
    const cookieConsent = await CookieConsent.findOne({
      userId: c.get("user")?.userId,
    }).lean();
    if (!cookieConsent) {
      return {
        status: 400,
        message: "No cookie consent found for this user.",
      };
    }

    const xsrfToken = getCookie(c, "XSRF-TOKEN");
    const cookieConsentData = {
      ...cookieConsent,
      xsrfToken: xsrfToken || null,
    };

    return {
      status: 200,
      message: "Cookie consent retrieved successfully.",
      cookieConsent: cookieConsentData,
    };
  } catch (error) {
    throw error;
  }
};

/**
 * Deletes a specific cookie.
 * @param {Response} res - The Express response object.
 * @param {{name: string}} cookieDetails - The details of the cookie to delete.
 * @returns {Promise<ServiceResponse>} The result of the cookie deletion operation.
 */
export const deleteCookieService = async (
  cookieDetails: CookieByNamePayload,
  c: Context,
): Promise<ServiceResponse> => {
  try {
    const { name } = cookieDetails;

    deleteCookie(c, name);

    return {
      status: 200,
      message: "Cookie deleted successfully.",
    };
  } catch (error) {
    throw error;
  }
};

/**
 * Deletes all cookies.
 * @param {Request} req - The Express request object.
 * @param {Response} res - The Express response object.
 * @returns {Promise<ServiceResponse>} The result of the cookie deletion operation.
 */
export const deleteAllCookiesService = async (
  c: Context,
): Promise<ServiceResponse> => {
  try {
    const cookies = c.req.header("cookie");

    if (cookies) {
      for (const cookie of cookies) {
        deleteCookie(c, cookie);
      }
    }

    const isProduction = process.env.NODE_ENV === "production";
    const aMonthMaxAge = parseInt(process.env.COOKIE_EXP || "60", 10);
    const aMonthMaxAgeInMs = aMonthMaxAge * 24 * 60 * 60 * 1000;
    const cookieOptions: CookieOptions = {
      httpOnly: true,
      maxAge: aMonthMaxAgeInMs,
      path: "/",
      secure: isProduction,
      sameSite: isProduction ? "none" : "lax",
    };

    const currentDate = new Date();
    const expiresAt = new Date(
      currentDate.getTime() + aMonthMaxAgeInMs,
    ).toISOString(); // ISO format expiration

    setCookie(
      c,
      "cookieConsent",
      JSON.stringify({ consent: false, expiresAt }),
      cookieOptions,
    );

    return {
      status: 200,
      message: "All cookies deleted successfully.",
    };
  } catch (error) {
    throw error;
  }
};
