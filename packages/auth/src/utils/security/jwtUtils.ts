import { User } from "@repo/users/models/user";
import { type Role } from "../../models/role";
import { type JwtVariables, sign, verify } from "hono/jwt";
import type { SignatureAlgorithm } from "hono/utils/jwt/jwa";

export const createToken = async (
  payload: JwtVariables,
  algorithm: SignatureAlgorithm,
  expiresIn: number
): Promise<string> => {
  try {
    const currentTime = Date.now();

    const exp = Math.floor(currentTime / 1000) + expiresIn;

    return sign({ ...payload, exp }, process.env.JWT_SECRET!, algorithm);
  } catch (error) {
    throw error;
  }
};

export const verifyToken = async (
  token: string,
  algorithm: SignatureAlgorithm
): Promise<any | null> => {
  try {
    const decoded = await verify(token, process.env.JWT_SECRET!, {
      alg: algorithm,
    });

    const userId = decoded?.userId as string;

    const user = await User.findById(userId).populate<{
      role: Role;
    }>("role");

    if (!user) return null;

    decoded.userId = userId;
    decoded.userRole = user.role.roleType;
    decoded.email = user.email;

    return decoded as any;
  } catch (error) {
    console.error({ error });

    return null;
  }
};
