"use client";

import { PasswordSignUpFlow } from "@repo/components";
import type { PasswordSignUpData } from "@repo/components";
import { useRouter } from "next/navigation";

export default function PasswordSignUpPage() {
  const router = useRouter();

  const handleComplete = async (data: PasswordSignUpData) => {
    try {
      const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

      // Complete signup with password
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
          password: data.password
        }),
        credentials: 'include',
      });

      if (!response.ok) {
        throw new Error('Failed to complete signup');
      }

      // On success, redirect to dashboard
      router.push("/");
    } catch (error) {
      console.error('Error completing password signup:', error);
      alert('Failed to complete signup. Please try again.');
    }
  };

  const handleBackToHome = () => {
    router.push("/");
  };

  return (
    <PasswordSignUpFlow
      onComplete={handleComplete}
      onBackToHome={handleBackToHome}
    />
  );
}
