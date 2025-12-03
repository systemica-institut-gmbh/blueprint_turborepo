"use client";

import { SignInFlow } from "@repo/components";
import type { AuthMethod } from "@repo/components";
import { useRouter } from "next/navigation";

export default function SignInPage() {
  const router = useRouter();

  const handleSubmitEmail = async (email: string): Promise<AuthMethod[]> => {
    try {
      const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

      const response = await fetch(`${API_URL}/api/auth/signin/email`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email }),
        credentials: 'include',
      });

      if (!response.ok) {
        throw new Error('Email not found');
      }

      const data = await response.json();
      // API should return available auth methods
      // For now, return both if API doesn't specify
      return data.authMethods || ["password", "passkey"];
    } catch (error) {
      console.error('Error submitting email:', error);
      throw error;
    }
  };

  const handlePasswordSignin = async (password: string) => {
    try {
      const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

      const response = await fetch(`${API_URL}/api/auth/signin/first-factor`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          authFactorData: { password }
        }),
        credentials: 'include',
      });

      if (!response.ok) {
        throw new Error('Invalid password');
      }

      // On success, redirect to dashboard
      router.push("/");
    } catch (error) {
      console.error('Error with password signin:', error);
      throw error;
    }
  };

  const handlePasskeySignin = async (passkeyResponse: any) => {
    try {
      const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

      const response = await fetch(`${API_URL}/api/auth/signin/first-factor`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          authFactorData: { passkeyResponse }
        }),
        credentials: 'include',
      });

      if (!response.ok) {
        throw new Error('Passkey authentication failed');
      }

      // On success, redirect to dashboard
      router.push("/");
    } catch (error) {
      console.error('Error with passkey signin:', error);
      throw error;
    }
  };

  const handleGetSigninOptions = async () => {
    try {
      const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

      const response = await fetch(`${API_URL}/api/auth/passkey/signin-options`, {
        method: 'GET',
        credentials: 'include',
      });

      if (!response.ok) {
        throw new Error('Failed to get passkey signin options');
      }

      return await response.json();
    } catch (error) {
      console.error('Error getting passkey signin options:', error);
      throw error;
    }
  };

  const handleComplete = (data: any) => {
    console.log("Sign in completed:", data);
    // User is now signed in
  };

  const handleBackToHome = () => {
    router.push("/");
  };

  return (
    <SignInFlow
      onComplete={handleComplete}
      onBackToHome={handleBackToHome}
      onSubmitEmail={handleSubmitEmail}
      onPasswordSignin={handlePasswordSignin}
      onPasskeySignin={handlePasskeySignin}
      onGetSigninOptions={handleGetSigninOptions}
    />
  );
}
