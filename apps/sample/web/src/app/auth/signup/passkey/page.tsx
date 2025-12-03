"use client";

import { PasskeySignUpFlow } from "@repo/components";
import type { PasskeySignUpData } from "@repo/components";
import { useRouter } from "next/navigation";

export default function PasskeySignUpPage() {
  const router = useRouter();

  const handleGetSignupOptions = async (data: {
    email: string;
    firstName: string;
    lastName: string;
  }) => {
    try {
      const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

      // Call your API to get passkey signup options
      const response = await fetch(`${API_URL}/api/auth/passkey/signup-options`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: data.email,
          firstName: data.firstName,
          lastName: data.lastName
        }),
        credentials: 'include', // Include cookies for session
      });

      if (!response.ok) {
        throw new Error('Failed to get passkey signup options');
      }

      const options = await response.json();
      return options;
    } catch (error) {
      console.error('Error getting passkey signup options:', error);
      throw error;
    }
  };

  const handleComplete = async (data: PasskeySignUpData) => {
    try {
      const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

      // Complete signup with passkey
      const response = await fetch(`${API_URL}/api/auth/signup`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: data.email,
          firstName: data.firstName,
          lastName: data.lastName,
          dob: data.dob,
          passkeyResponse: data.passkeyResponse
        }),
        credentials: 'include', // Include cookies for session
      });

      if (!response.ok) {
        throw new Error('Failed to complete signup');
      }

      // On success, redirect to dashboard
      router.push("/");
    } catch (error) {
      console.error('Error completing passkey signup:', error);
      alert('Failed to complete signup. Please try again.');
    }
  };

  const handleBackToHome = () => {
    router.push("/");
  };

  return (
    <PasskeySignUpFlow
      onComplete={handleComplete}
      onBackToHome={handleBackToHome}
      onGetSignupOptions={handleGetSignupOptions}
    />
  );
}
