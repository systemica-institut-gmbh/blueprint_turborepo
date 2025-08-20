import type { Context, Next } from "hono";
import type { DecodedUser } from "@repo/users/interfaces/decoded";
import type { CookieOptions } from "hono/utils/cookie";
import { getCookie, setCookie } from "hono/cookie";

import { getConfig } from "../configs/auth/authConfig";
import type { JWTPayload } from "hono/utils/jwt/types";

const REFRESH_COOKIE_OPTIONS: CookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "strict",
  path: "/",
};

export const authenticateUser =
  (allowUnauthenticated: boolean = false) =>
  async (c: Context, next: Next) => {
    try {
      const authConfig = getConfig();

      const refreshToken = getCookie(c, "refreshToken");
      const accessToken = c.req.header("x-access-token") as string | undefined;

      let payload: (DecodedUser & JWTPayload) | null = null;

      if (accessToken) {
        payload = await authConfig.verifyToken(
          accessToken,
          authConfig.algorithm
        );
      }

      if (payload) {
        c.set("user", payload);
      } else {
        if (!allowUnauthenticated) {
          return c.json({ message: "Unauthorized" }, 401);
        }
      }

      if (refreshToken) {
        const refreshPayload = await authConfig.verifyToken(
          refreshToken,
          authConfig.algorithm
        );
        if (refreshPayload) {
          const currentTimestamp = Math.floor(Date.now() / 1000);
          const refreshIssuedAt = refreshPayload.iat || 0;

          const refreshThreshold = authConfig?.refreshTokenExpiresIn * (2 / 3);
          const shouldRefresh =
            currentTimestamp - refreshIssuedAt >= refreshThreshold;

          let newRefreshToken = refreshToken;
          if (shouldRefresh) {
            newRefreshToken = await authConfig.createToken(
              {
                jwtPayload: {
                  userId: refreshPayload.userId,
                  email: refreshPayload.email,
                  userRole: refreshPayload.userRole,
                },
              },
              authConfig.algorithm,
              authConfig?.refreshTokenExpiresIn
            );
          }
          setCookie(c, "refreshToken", newRefreshToken, {
            ...REFRESH_COOKIE_OPTIONS,
            maxAge: authConfig?.refreshTokenExpiresIn * 1000,
          });
        }
      }
      return next();
    } catch (error) {
      console.log({ error });

      return c.json({ message: "Unauthorized" }, 401);
    }
  };

export const requireRole =
  (roles: number[] | -1, negRoles?: number[]) =>
  async (c: Context, next: Next) => {
    let authorized = false;

    const user = c.get("user") as DecodedUser;

    if (roles === -1) {
      authorized = true;
    } else {
      authorized = roles.includes(user.userRole as number);
    }

    if (negRoles) {
      authorized = !negRoles.includes(user.userRole as number);
    }

    // If the user is not authorized, return an error
    if (!authorized) {
      return c.json(
        {
          message: "Unauthorized! Required Role is not present in the User!",
        },
        401
      );
    }

    next();
  };
