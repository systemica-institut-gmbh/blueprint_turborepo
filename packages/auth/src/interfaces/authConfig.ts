import { type DecodedUser } from "@repo/users/interfaces/decoded";
import { type JwtVariables } from "hono/jwt";
import type { SignatureAlgorithm } from "hono/utils/jwt/jwa";

export interface AuthConfig {
  algorithm: SignatureAlgorithm;
  createToken: (
    payload: JwtVariables<Partial<DecodedUser>>,
    algorithm: SignatureAlgorithm,
    expiresIn: number
  ) => Promise<string>;
  verifyToken: (
    token: string,
    algorithm: SignatureAlgorithm
  ) => Promise<any | null>;
  // ) => Promise<IDecodedUser | null>;
  accessTokenExpiresIn: number;
  refreshTokenExpiresIn: number;
}
