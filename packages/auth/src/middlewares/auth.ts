import type { Context, Next } from "hono";
import type { DecodedUser } from "@repo/users/interfaces/decoded";
import type { CookieOptions } from "hono/utils/cookie";
import { getCookie, setCookie } from "hono/cookie";

import { getConfig } from "../configs/auth";
import type { JWTPayload } from "hono/utils/jwt/types";

const REFRESH_COOKIE_OPTIONS: CookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "strict",
  path: "/",
};

export interface AuthOptions {
  allowUnauthenticated?: boolean;
  roles?: number[] | -1;
  negRoles?: number[];
}

export const authenticate =
  (options: AuthOptions = {}) =>
  async (c: Context, next: Next) => {
    const { allowUnauthenticated = false, roles, negRoles } = options;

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

      // Handle refresh token logic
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

      // Handle role checking if roles are specified
      if (roles !== undefined) {
        const user = c.get("user") as DecodedUser;

        if (!user) {
          return c.json({ message: "Unauthorized" }, 401);
        }

        let authorized = false;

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
              message:
                "Unauthorized! Required Role is not present in the User!",
            },
            401
          );
        }
      }

      return next();
    } catch (error) {
      console.log({ error });

      return c.json({ message: "Unauthorized" }, 401);
    }
  };

// Backward compatibility exports
export const authenticateUser = (allowUnauthenticated: boolean = false) =>
  authenticate({ allowUnauthenticated });

export const requireRole = (roles: number[] | -1, negRoles?: number[]) =>
  authenticate({ roles, negRoles });
