import type { DecodedUser } from "@repo/users/interfaces/decoded";
import type { JwtVariables } from "hono/jwt";
import type { SignatureAlgorithm } from "hono/utils/jwt/jwa";
import type { JWTPayload } from "hono/utils/jwt/types";

export interface AuthConfig {
  algorithm: SignatureAlgorithm;
  createToken: (
    payload: JwtVariables<DecodedUser>,
    algorithm: SignatureAlgorithm,
    expiresIn: number
  ) => Promise<string>;
  verifyToken: (
    token: string,
    algorithm: SignatureAlgorithm
  ) => Promise<(DecodedUser & JWTPayload) | null>;
  accessTokenExpiresIn: number;
  refreshTokenExpiresIn: number;
}
