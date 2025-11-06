"use client";

import { SignIn } from "@repo/components";
import { useRouter } from "next/navigation";

export default function SignInPage() {
  const router = useRouter();

  const handleSubmit = (email: string, password: string) => {
    console.log("Sign in submitted:", { email, password });
    // Handle sign in logic here
    alert(`Signing in with email: ${email}`);
  };

  const handleGoogleSignIn = () => {
    console.log("Google sign in clicked");
    // Handle Google sign in logic here
    alert("Redirecting to Google sign in...");
  };

  const handleBackToHome = () => {
    router.push("/");
  };

  return (
    <SignIn
      onSubmit={handleSubmit}
      onGoogleSignIn={handleGoogleSignIn}
      onBackToHome={handleBackToHome}
      userName="Hubert Haas"
      userSubtitle="Buena Hauserverwalter"
    />
  );
}
