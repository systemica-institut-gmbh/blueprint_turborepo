"use client";

import { SignUp } from "@repo/components";
import type { SignUpFormData } from "@repo/components";
import { useRouter } from "next/navigation";

export default function SignUpPage() {
  const router = useRouter();

  const handleSubmit = (data: SignUpFormData) => {
    console.log("Sign up submitted:", data);
    // Handle sign up logic here
    alert(`Account created for: ${data.email}`);
  };

  const handleGoogleSignUp = () => {
    console.log("Google sign up clicked");
    // Navigate to Google sign up flow
    router.push("/auth/google-signup-flow");
  };

  const handleBackToHome = () => {
    router.push("/");
  };

  return (
    <SignUp
      onSubmit={handleSubmit}
      onGoogleSignUp={handleGoogleSignUp}
      onBackToHome={handleBackToHome}
      userName="Hubert Haas"
      userSubtitle="Buena Hauserverwalter"
    />
  );
}
