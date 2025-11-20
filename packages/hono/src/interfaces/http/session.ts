declare enum AuthMethod {
  PASSWORD = "password",
  TOTP = "totp",
  PASSKEYS = "passkeys",
}
export interface ExtendedSession {
  email: string;
  firstFactorAttempts: number;
  secondFactorAttempts: number;
  authFlow: string;
  authMethods: {
    current: string;
    methods: {
      name: AuthMethod;
      isCompleted: boolean;
    }[];
  };
  secrets: {
    emailOtp?: string;
    passkeyChallenge?: string;
    recoveryCodes?: string;
  };
  paymentId?: string;
}

export interface DecodedUser {
  userId: string;
  email?: string;
  userRole?: number;
}
