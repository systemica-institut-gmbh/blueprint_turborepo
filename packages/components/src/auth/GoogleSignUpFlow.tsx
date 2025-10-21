"use client";

import React, { useState } from "react";
import { Button } from "@repo/ui/button";
import { Input } from "@repo/ui/input";
import { Heading } from "@repo/ui/heading";
import { Text } from "@repo/ui/text";
import { Progress } from "@repo/ui/progress";
import { cn } from "@repo/ui/utils";
import type { GoogleSignUpFlowProps, GoogleSignUpStep, GoogleSignUpData } from "./types";

export function GoogleSignUpFlow({
  userEmail = "",
  onComplete,
  onBackToHome,
  onResendOTP,
}: GoogleSignUpFlowProps) {
  const [currentStep, setCurrentStep] = useState<GoogleSignUpStep>("personal-info");
  const [formData, setFormData] = useState({
    firstName: "",
    dateOfBirth: "",
    otp: "",
    password: "",
    confirmPassword: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Calculate progress percentage based on current step
  const getProgressPercentage = () => {
    switch (currentStep) {
      case "personal-info":
        return 25;
      case "otp-verification":
        return 50;
      case "password-setup":
        return 75;
      case "complete":
        return 100;
      default:
        return 0;
    }
  };

  // Step 1: Personal Information (First Name & DOB)
  const renderPersonalInfoStep = () => {
    const validateStep = () => {
      const newErrors: Record<string, string> = {};

      if (!formData.firstName.trim()) {
        newErrors.firstName = "First name is required";
      }

      if (!formData.dateOfBirth) {
        newErrors.dateOfBirth = "Date of birth is required";
      } else {
        const dob = new Date(formData.dateOfBirth);
        const today = new Date();
        const age = today.getFullYear() - dob.getFullYear();
        if (age < 13) {
          newErrors.dateOfBirth = "You must be at least 13 years old";
        }
      }

      setErrors(newErrors);
      return Object.keys(newErrors).length === 0;
    };

    const handleNext = () => {
      if (validateStep()) {
        setCurrentStep("otp-verification");
      }
    };

    return (
      <div className="space-y-6">
        <div className="text-center mb-6">
          <Heading level="h3" className="mb-2">
            Complete Your Profile
          </Heading>
          <Text size="sm" className="text-muted-foreground">
            We need a few more details to set up your account
          </Text>
        </div>

        <Input
          type="text"
          label="First Name"
          placeholder="Enter your first name"
          value={formData.firstName}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
            setFormData((prev) => ({ ...prev, firstName: e.target.value }));
            setErrors((prev) => ({ ...prev, firstName: "" }));
          }}
          error={errors.firstName}
          size="lg"
        />

        <Input
          type="date"
          label="Date of Birth"
          value={formData.dateOfBirth}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
            setFormData((prev) => ({ ...prev, dateOfBirth: e.target.value }));
            setErrors((prev) => ({ ...prev, dateOfBirth: "" }));
          }}
          error={errors.dateOfBirth}
          size="lg"
        />

        <Button type="button" variant="primary" size="lg" className="w-full" onClick={handleNext}>
          Continue
        </Button>
      </div>
    );
  };

  // Step 2: OTP Verification
  const renderOTPStep = () => {
    const validateStep = () => {
      const newErrors: Record<string, string> = {};

      if (!formData.otp) {
        newErrors.otp = "OTP is required";
      } else if (formData.otp.length !== 6) {
        newErrors.otp = "OTP must be 6 digits";
      }

      setErrors(newErrors);
      return Object.keys(newErrors).length === 0;
    };

    const handleNext = () => {
      if (validateStep()) {
        setCurrentStep("password-setup");
      }
    };

    return (
      <div className="space-y-6">
        <div className="text-center mb-6">
          <Heading level="h3" className="mb-2">
            Verify Your Email
          </Heading>
          <Text size="sm" className="text-muted-foreground">
            We've sent a verification code to
          </Text>
          <Text size="sm" weight="medium" className="mt-1">
            {userEmail}
          </Text>
        </div>

        <Input
          type="text"
          label="Enter OTP"
          placeholder="000000"
          value={formData.otp}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
            const value = e.target.value.replace(/\D/g, "").slice(0, 6);
            setFormData((prev) => ({ ...prev, otp: value }));
            setErrors((prev) => ({ ...prev, otp: "" }));
          }}
          error={errors.otp}
          size="lg"
          maxLength={6}
          className="text-center text-2xl tracking-widest"
        />

        <div className="text-center">
          <Text size="sm" className="text-muted-foreground">
            Didn't receive the code?{" "}
            <button
              type="button"
              onClick={onResendOTP}
              className="text-primary-500 hover:text-primary-600 font-medium"
            >
              Resend
            </button>
          </Text>
        </div>

        <div className="flex gap-3">
          <Button
            type="button"
            variant="outline"
            size="lg"
            className="flex-1"
            onClick={() => setCurrentStep("personal-info")}
          >
            Back
          </Button>
          <Button type="button" variant="primary" size="lg" className="flex-1" onClick={handleNext}>
            Verify
          </Button>
        </div>
      </div>
    );
  };

  // Step 3: Password Setup
  const renderPasswordStep = () => {
    const validateStep = () => {
      const newErrors: Record<string, string> = {};

      if (!formData.password) {
        newErrors.password = "Password is required";
      } else if (formData.password.length < 8) {
        newErrors.password = "Password must be at least 8 characters";
      } else if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(formData.password)) {
        newErrors.password = "Password must contain uppercase, lowercase, and number";
      }

      if (!formData.confirmPassword) {
        newErrors.confirmPassword = "Please confirm your password";
      } else if (formData.password !== formData.confirmPassword) {
        newErrors.confirmPassword = "Passwords do not match";
      }

      setErrors(newErrors);
      return Object.keys(newErrors).length === 0;
    };

    const handleComplete = () => {
      if (validateStep()) {
        const data: GoogleSignUpData = {
          firstName: formData.firstName,
          dateOfBirth: formData.dateOfBirth,
          password: formData.password,
          otp: formData.otp,
        };
        onComplete?.(data);
        setCurrentStep("complete");
      }
    };

    return (
      <div className="space-y-6">
        <div className="text-center mb-6">
          <Heading level="h3" className="mb-2">
            Set Your Password
          </Heading>
          <Text size="sm" className="text-muted-foreground">
            Create a strong password to secure your account
          </Text>
        </div>

        <Input
          type="password"
          label="Password"
          placeholder="Create a strong password"
          value={formData.password}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
            setFormData((prev) => ({ ...prev, password: e.target.value }));
            setErrors((prev) => ({ ...prev, password: "" }));
          }}
          error={errors.password}
          size="lg"
        />

        <div className="bg-neutral-50 rounded p-3">
          <Text size="xs" className="text-neutral-600">
            Password must contain:
          </Text>
          <ul className="text-xs text-neutral-600 mt-2 space-y-1 list-disc list-inside">
            <li>At least 8 characters</li>
            <li>One uppercase letter</li>
            <li>One lowercase letter</li>
            <li>One number</li>
          </ul>
        </div>

        <Input
          type="password"
          label="Confirm Password"
          placeholder="Re-enter your password"
          value={formData.confirmPassword}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
            setFormData((prev) => ({ ...prev, confirmPassword: e.target.value }));
            setErrors((prev) => ({ ...prev, confirmPassword: "" }));
          }}
          error={errors.confirmPassword}
          size="lg"
        />

        <div className="flex gap-3">
          <Button
            type="button"
            variant="outline"
            size="lg"
            className="flex-1"
            onClick={() => setCurrentStep("otp-verification")}
          >
            Back
          </Button>
          <Button
            type="button"
            variant="primary"
            size="lg"
            className="flex-1"
            onClick={handleComplete}
          >
            Complete Setup
          </Button>
        </div>
      </div>
    );
  };

  // Step 4: Complete
  const renderCompleteStep = () => {
    return (
      <div className="text-center space-y-6">
        <div className="mx-auto w-16 h-16 bg-success-100 rounded-full flex items-center justify-center">
          <svg
            className="w-8 h-8 text-success-600"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
        </div>

        <div>
          <Heading level="h3" className="mb-2">
            Account Created Successfully!
          </Heading>
          <Text size="sm" className="text-muted-foreground">
            Your account has been set up and you're ready to go
          </Text>
        </div>

        <Button type="button" variant="primary" size="lg" className="w-full" onClick={onBackToHome}>
          Go to Home
        </Button>
      </div>
    );
  };

  // Step Progress Indicator with Labels
  const renderStepIndicator = () => {
    const steps = [
      { id: "personal-info", label: "Personal Info" },
      { id: "otp-verification", label: "Verify Email" },
      { id: "password-setup", label: "Set Password" },
    ];
    const currentStepIndex = steps.findIndex((step) => step.id === currentStep);

    if (currentStep === "complete") return null;

    return (
      <div className="mb-8">
        {/* Progress Bar */}
        <div className="mb-4">
          <Progress value={getProgressPercentage()} variant="default" size="md" />
          <div className="flex justify-between mt-2">
            <Text size="xs" className="text-neutral-500">
              Step {currentStepIndex + 1} of {steps.length}
            </Text>
            <Text size="xs" className="text-neutral-500">
              {getProgressPercentage()}% Complete
            </Text>
          </div>
        </div>

        {/* Step Circles */}
        <div className="flex items-center justify-center">
          {steps.map((step, index) => (
            <React.Fragment key={step.id}>
              <div className="flex flex-col items-center">
                <div
                  className={cn(
                    "w-8 h-8 sm:w-10 sm:h-10 rounded-full flex items-center justify-center text-xs sm:text-sm font-medium transition-colors",
                    index <= currentStepIndex
                      ? "bg-primary-500 text-white"
                      : "bg-neutral-200 text-neutral-500"
                  )}
                >
                  {index < currentStepIndex ? (
                    <svg className="w-4 h-4 sm:w-5 sm:h-5" fill="currentColor" viewBox="0 0 20 20">
                      <path
                        fillRule="evenodd"
                        d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                        clipRule="evenodd"
                      />
                    </svg>
                  ) : (
                    index + 1
                  )}
                </div>
                <Text
                  size="xs"
                  className={cn(
                    "mt-2 text-center hidden sm:block",
                    index <= currentStepIndex ? "text-neutral-700 font-medium" : "text-neutral-400"
                  )}
                >
                  {step.label}
                </Text>
              </div>
              {index < steps.length - 1 && (
                <div
                  className={cn(
                    "w-12 sm:w-16 md:w-20 h-1 mx-2 transition-colors",
                    index < currentStepIndex ? "bg-primary-500" : "bg-neutral-200"
                  )}
                />
              )}
            </React.Fragment>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-neutral-50 px-4 py-8 sm:py-12">
      <div className="w-full max-w-md">
        <div className="bg-white rounded-lg shadow-md p-6 sm:p-8">
          {renderStepIndicator()}

          {currentStep === "personal-info" && renderPersonalInfoStep()}
          {currentStep === "otp-verification" && renderOTPStep()}
          {currentStep === "password-setup" && renderPasswordStep()}
          {currentStep === "complete" && renderCompleteStep()}

          {/* Back to Home - Show on all steps except complete */}
          {currentStep !== "complete" && onBackToHome && (
            <div className="mt-6 text-center">
              <button
                type="button"
                onClick={onBackToHome}
                className="text-sm text-neutral-500 hover:text-neutral-700 transition-colors"
              >
                ← Back to home
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
