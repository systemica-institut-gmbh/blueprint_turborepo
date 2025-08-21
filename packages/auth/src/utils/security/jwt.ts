import { User } from "@repo/users/models/user";
import { type Role } from "../../models/role";
import { type JwtVariables, sign, verify } from "hono/jwt";
import type { SignatureAlgorithm } from "hono/utils/jwt/jwa";
import type { DecodedUser } from "@repo/users/interfaces/decoded";
import type { JWTPayload } from "hono/utils/jwt/types";

export const createToken = async (
  payload: JwtVariables,
  algorithm: SignatureAlgorithm,
  expiresIn: number
): Promise<string> => {
  try {
    const currentTime = Date.now();

    const exp = Math.floor(currentTime / 1000) + expiresIn;

    let token: string;
    if (algorithm === "EdDSA") {
      token = await sign(
        { ...payload.jwtPayload, exp },
        JSON.parse(process.env.PRIVATE_JWK!),
        algorithm
      );
    } else {
      token = await sign(
        { ...payload.jwtPayload, exp },
        process.env.JWT_SECRET!,
        algorithm
      );
    }

    return token;
  } catch (error) {
    throw error;
  }
};

export const verifyToken = async (
  token: string,
  algorithm: SignatureAlgorithm
): Promise<(DecodedUser & JWTPayload) | null> => {
  try {
    let decoded: (DecodedUser & JWTPayload) | null = null;
    if (algorithm === "EdDSA") {
      decoded = (await verify(token, JSON.parse(process.env.PUBLIC_JWK!), {
        alg: algorithm,
      })) as DecodedUser & JWTPayload;
    } else {
      decoded = (await verify(token, process.env.JWT_SECRET!, {
        alg: algorithm,
      })) as DecodedUser & JWTPayload;
    }

    const userId = decoded?.userId;

    const user = await User.findById(userId).populate<{
      role: Role;
    }>("role");

    if (!user) return null;

    decoded.userRole = user.role.roleType;
    decoded.email = user.email;

    return decoded;
  } catch (error) {
    console.error({ error });

    return null;
  }
};
