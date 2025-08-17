import { AuthMethod } from "@repo/auth/interfaces/auth";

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
