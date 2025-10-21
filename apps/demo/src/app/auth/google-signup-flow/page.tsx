"use client";

import { GoogleSignUpFlow } from "@repo/components";
import type { GoogleSignUpData } from "@repo/components";
import { useRouter } from "next/navigation";

export default function GoogleSignUpFlowPage() {
  const router = useRouter();

  // In a real app, this would come from the Google OAuth response
  const userEmail = "user@example.com";

  const handleComplete = (data: GoogleSignUpData) => {
    console.log("Google sign up completed:", data);
    // Handle completion logic here (save to backend, etc.)
    alert(`Account setup completed for: ${data.firstName}`);
  };

  const handleBackToHome = () => {
    router.push("/");
  };

  const handleResendOTP = () => {
    console.log("Resend OTP clicked");
    // Handle OTP resend logic here
    alert("OTP has been resent to your email");
  };

  return (
    <GoogleSignUpFlow
      userEmail={userEmail}
      onComplete={handleComplete}
      onBackToHome={handleBackToHome}
      onResendOTP={handleResendOTP}
    />
  );
}
