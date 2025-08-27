export interface CookieConfig {
  mandatoryCookies: string[];
  cookieExpirationMs: number;
  secure: boolean;
  sameSite: "strict" | "lax" | "none";
  cookiePolicies: {
    essential: {
      name: string;
      purpose: string;
      expirationMs: number;
    }[];
    external: {
      name: string;
      purpose: string;
      expirationMs: number;
    }[];
  };
}
