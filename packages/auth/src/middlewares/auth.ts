import { type Context, type Next } from "hono";
import { type DecodedUser } from "@repo/users/interfaces/decoded";
import { type CookieOptions } from "hono/utils/cookie";
import { getCookie, setCookie } from "hono/cookie";

import { getConfig } from "../configs/auth/authConfig";

const REFRESH_COOKIE_OPTIONS: CookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "strict",
  path: "/",
};

export const authMiddleware =
  (excludedRoutes: string[]) => async (c: Context, next: Next) => {
    try {
      // Check if the route is excluded from authentication
      if (excludedRoutes.includes(c.req.path)) {
        return next(); // Skip authentication if route is excluded
      }

      const authConfig = getConfig();

      const refreshToken = getCookie(c, "refreshToken");
      const accessToken = c.req.header("x-access-token") as string | undefined;

      let payload: DecodedUser | null = null;

      if (accessToken) {
        payload = await authConfig.verifyToken(
          accessToken,
          authConfig.algorithm
        );
      }

      if (payload) {
        c.set("user", payload);
      } else {
        return c.json({ message: "Unauthorized" }, 401);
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
                userId: refreshPayload.userId,
                email: refreshPayload.email,
                userRole: refreshPayload.userRole,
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

/**
 * Middleware function to check if the user has the required role.
 * @param {number[]} roles - List of roles that are allowed to access the route.
 * @param {number[]} [negRoles] - List of roles that are NOT allowed to access the route.
 * @returns {Function} The Express middleware function for role-based authorization.
 */
export const authRole = (roles: number[], negRoles?: number[]) => {
  return async (c: Context, next: Next) => {
    try {
      const authConfig = getConfig();
      // Get the token from the request headers
      const token = c.req.header("x-access-token") as string | undefined;

      // If no token is provided, return an error
      if (!token) {
        return c.json(
          {
            message: "A token is required for authentication",
          },
          403
        );
      }

      // If user data is not available in the request, decode the token
      if (!c.get("user")) {
        try {
          // Verify token using EdDSA
          const payload = await authConfig.verifyToken(
            token,
            authConfig.algorithm
          );

          if (!payload) {
            return c.json({ message: "Invalid Token" }, 401);
          }

          const currentTime = Math.floor(Date.now() / 1000);
          const tokenExpireTime = parseInt(
            process.env.TOKEN_EXPIRE_TIME || "0",
            10
          );

          // Check if the token has expired
          if (payload.exp && payload.exp - currentTime > tokenExpireTime) {
            c.set("user", payload as DecodedUser); // Attach user to request
          } else {
            return c.json({ message: "Token Expired" }, 401);
          }
        } catch (error) {
          return c.json({ message: "Invalid Token" }, 401);
        }
      }

      let authorized = false;

      // If the role list contains -1, authorization is allowed for any role
      if (roles.length == 1 && roles[0] == -1) {
        authorized = true;
      } else {
        // Check if the user has any of the required roles
        roles.forEach((role) => {
          if (c.get("user")?.userRole == role) authorized = true;
        });
      }

      // Check if the user has any disallowed roles
      negRoles?.forEach((negRole) => {
        if (c.get("user")?.userRole == negRole) authorized = false;
      });

      // If the user is not authorized, return an error
      if (!authorized) {
        return c.json(
          {
            message: "Unauthorized! Required Role is not present in the User!",
          },
          401
        );
      }

      // If authorized, proceed to the next middleware/route handler
      next();
    } catch (err) {
      // If token verification fails, return an error
      return c.json(
        {
          message: "Token Expired",
        },
        401
      );
    }
  };
};
