"use client";

import React, { useState } from "react";
import { Button } from "@repo/ui/button";
import { Text } from "@repo/ui/text";
import { Calendar } from "../calendar/Calendar";
import { OTPVerification } from "./OTPVerification";
import { RecoveryCodes } from "./RecoveryCodes";
import type { PasswordSignUpFlowProps, PasswordSignUpStep } from "./types";

export function PasswordSignUpFlow({
  onComplete,
  onBackToHome,
}: PasswordSignUpFlowProps) {
  const [currentStep, setCurrentStep] = useState<PasswordSignUpStep>("email");
  const [formData, setFormData] = useState({
    email: "",
    firstName: "",
    lastName: "",
    dob: "",
    password: "",
    confirmPassword: "",
    otp: "",
    recoveryCodes: [] as string[],
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(undefined);

  const formatDateForDisplay = (date: Date | undefined): string => {
    if (!date) return "";
    const day = date.getDate().toString().padStart(2, "0");
    const month = (date.getMonth() + 1).toString().padStart(2, "0");
    const year = date.getFullYear();
    return `${day}.${month}.${year}`;
  };

  const handleDateSelect = (date: Date | undefined) => {
    setSelectedDate(date);
    if (date) {
      const year = date.getFullYear();
      const month = (date.getMonth() + 1).toString().padStart(2, "0");
      const day = date.getDate().toString().padStart(2, "0");
      const formattedDate = `${year}-${month}-${day}T00:00:00.000Z`;
      setFormData((prev) => ({ ...prev, dob: formattedDate }));
      setIsCalendarOpen(false);
      if (errors.dob) {
        setErrors((prev) => ({ ...prev, dob: "" }));
      }
    }
  };

  const handleChange =
    (field: string) => (e: React.ChangeEvent<HTMLInputElement>) => {
      setFormData((prev) => ({ ...prev, [field]: e.target.value }));
      if (errors[field]) {
        setErrors((prev) => ({ ...prev, [field]: "" }));
      }
    };

  const validateEmail = () => {
    const newErrors: Record<string, string> = {};
    if (!formData.email) {
      newErrors.email = "E-Mail ist erforderlich";
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = "Bitte geben Sie eine gültige E-Mail ein";
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const validatePersonalInfo = () => {
    const newErrors: Record<string, string> = {};
    if (!formData.firstName.trim()) {
      newErrors.firstName = "Vorname ist erforderlich";
    }
    if (!formData.lastName.trim()) {
      newErrors.lastName = "Nachname ist erforderlich";
    }
    if (!formData.dob) {
      newErrors.dob = "Geburtsdatum ist erforderlich";
    } else {
      const dob = new Date(formData.dob);
      const today = new Date();
      const age = today.getFullYear() - dob.getFullYear();
      if (age < 13) {
        newErrors.dob = "Sie müssen mindestens 13 Jahre alt sein";
      }
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const validatePassword = () => {
    const newErrors: Record<string, string> = {};
    if (!formData.password) {
      newErrors.password = "Passwort ist erforderlich";
    } else if (formData.password.length < 8) {
      newErrors.password = "Passwort muss mindestens 8 Zeichen lang sein";
    }
    if (!formData.confirmPassword) {
      newErrors.confirmPassword = "Bitte bestätigen Sie Ihr Passwort";
    } else if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = "Passwörter stimmen nicht überein";
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateEmail()) return;

    try {
      const API_URL = typeof window !== 'undefined'
        ? (window as any).NEXT_PUBLIC_API_URL || 'http://localhost:4000'
        : 'http://localhost:4000';

      // Call API to send OTP
      const response = await fetch(`${API_URL}/api/auth/signup/otp`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email: formData.email }),
        credentials: 'include',
      });

      if (!response.ok) {
        throw new Error('Failed to send OTP');
      }

      setCurrentStep("verify-otp");
    } catch (error: any) {
      setErrors({ email: error.message || "Fehler beim Senden des OTP" });
    }
  };

  const handleOTPVerify = async (otp: string) => {
    try {
      const API_URL = typeof window !== 'undefined'
        ? (window as any).NEXT_PUBLIC_API_URL || 'http://localhost:4000'
        : 'http://localhost:4000';

      // Verify OTP with API
      const verifyResponse = await fetch(`${API_URL}/api/auth/signup/verify-otp`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ otp }),
        credentials: 'include',
      });

      if (!verifyResponse.ok) {
        throw new Error('Invalid OTP');
      }

      setFormData((prev) => ({ ...prev, otp }));

      // Generate recovery codes
      const codesResponse = await fetch(`${API_URL}/api/auth/recovery/codes`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ length: 4 }),
        credentials: 'include',
      });

      if (!codesResponse.ok) {
        throw new Error('Failed to generate recovery codes');
      }

      const { codes } = await codesResponse.json();
      setFormData((prev) => ({ ...prev, recoveryCodes: codes }));
      setCurrentStep("recovery-codes");
    } catch (error: any) {
      throw error; // OTPVerification component will handle this
    }
  };

  const handleOTPResend = async () => {
    try {
      const API_URL = typeof window !== 'undefined'
        ? (window as any).NEXT_PUBLIC_API_URL || 'http://localhost:4000'
        : 'http://localhost:4000';

      const response = await fetch(`${API_URL}/api/auth/signup/otp`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email: formData.email }),
        credentials: 'include',
      });

      if (!response.ok) {
        throw new Error('Failed to resend OTP');
      }
    } catch (error: any) {
      throw error; // OTPVerification component will handle this
    }
  };

  const handleRecoveryCodesConfirm = () => {
    setCurrentStep("personal-info");
  };

  const handlePersonalInfoSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (validatePersonalInfo()) {
      setCurrentStep("password");
    }
  };

  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (validatePassword()) {
      onComplete?.(formData);
      setCurrentStep("complete");
    }
  };

  const getProgressPercentage = () => {
    const steps: PasswordSignUpStep[] = ["email", "verify-otp", "recovery-codes", "personal-info", "password", "complete"];
    const currentIndex = steps.indexOf(currentStep);
    return ((currentIndex + 1) / steps.length) * 100;
  };

  // Render different steps
  if (currentStep === "verify-otp") {
    return (
      <OTPVerification
        email={formData.email}
        onVerify={handleOTPVerify}
        onResend={handleOTPResend}
        onBack={() => setCurrentStep("email")}
      />
    );
  }

  if (currentStep === "recovery-codes") {
    return (
      <RecoveryCodes
        codes={formData.recoveryCodes}
        onConfirm={handleRecoveryCodesConfirm}
        onBack={() => setCurrentStep("verify-otp")}
      />
    );
  }

  if (currentStep === "complete") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background px-4 py-8">
        <div className="w-full max-w-sm">
          <div className="bg-background rounded-xl p-8 border border-border shadow-sm text-center">
            <div className="mx-auto w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mb-4">
              <svg
                className="w-8 h-8 text-green-600"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <h2 className="text-foreground text-2xl font-bold mb-2 leading-tight font-inter tracking-tighter">
              Konto erfolgreich erstellt!
            </h2>
            <Text className="text-muted-foreground text-sm mb-6 font-inter tracking-tighter">
              Ihr Konto wurde eingerichtet und Sie können loslegen
            </Text>
            <Button
              type="button"
              onClick={onBackToHome}
              className="w-full font-inter font-medium"
            >
              Zur Startseite
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4 py-8">
      <div className="w-full max-w-sm">
        <div className="bg-background rounded-xl p-8 border border-border shadow-sm">
          {/* Progress indicator */}
          <div className="mb-6">
            <div className="h-1 bg-border rounded-full overflow-hidden">
              <div
                className="h-full bg-primary transition-all duration-300 ease-out"
                style={{ width: `${getProgressPercentage()}%` }}
              />
            </div>
          </div>

          <h2 className="text-foreground text-2xl font-bold mb-6 leading-tight font-inter tracking-tighter">
            {currentStep === "email" && "Konto erstellen"}
            {currentStep === "personal-info" && "Persönliche Informationen"}
            {currentStep === "password" && "Passwort erstellen"}
          </h2>

          {/* Email Step */}
          {currentStep === "email" && (
            <form onSubmit={handleEmailSubmit} className="space-y-8">
              <div>
                <label className="block text-foreground text-sm mb-2 font-inter tracking-tighter font-bold">
                  E-Mail
                </label>
                <input
                  type="email"
                  placeholder="ihre.email@beispiel.de"
                  value={formData.email}
                  onChange={handleChange("email")}
                  className="w-full border-0 border-b-2 border-gray-200 bg-transparent pb-2 text-base font-normal text-foreground transition-colors focus:border-black focus:outline-none font-inter"
                />
                {errors.email && (
                  <p className="mt-1 text-sm text-red-500">{errors.email}</p>
                )}
              </div>

              <Button type="submit" className="w-full mt-6 font-inter font-medium">
                Weiter
              </Button>
            </form>
          )}

          {/* Personal Info Step */}
          {currentStep === "personal-info" && (
            <form onSubmit={handlePersonalInfoSubmit} className="space-y-8">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div>
                  <label className="block text-foreground text-sm mb-2 font-inter tracking-tighter font-bold">
                    Vorname
                  </label>
                  <input
                    type="text"
                    placeholder="Ihr Vorname"
                    value={formData.firstName}
                    onChange={handleChange("firstName")}
                    className="w-full border-0 border-b-2 border-gray-200 bg-transparent pb-2 text-base font-normal text-foreground transition-colors focus:border-black focus:outline-none font-inter"
                  />
                  {errors.firstName && (
                    <p className="mt-1 text-sm text-red-500">{errors.firstName}</p>
                  )}
                </div>

                <div>
                  <label className="block text-foreground text-sm mb-2 font-inter tracking-tighter font-bold">
                    Nachname
                  </label>
                  <input
                    type="text"
                    placeholder="Ihr Nachname"
                    value={formData.lastName}
                    onChange={handleChange("lastName")}
                    className="w-full border-0 border-b-2 border-gray-200 bg-transparent pb-2 text-base font-normal text-foreground transition-colors focus:border-black focus:outline-none font-inter"
                  />
                  {errors.lastName && (
                    <p className="mt-1 text-sm text-red-500">{errors.lastName}</p>
                  )}
                </div>
              </div>

              <div className="relative">
                <label className="block text-foreground text-sm mb-2 font-inter tracking-tighter font-bold">
                  Geburtsdatum
                </label>
                <div className="relative">
                  <input
                    type="text"
                    readOnly
                    placeholder="TT.MM.JJJJ"
                    value={formatDateForDisplay(selectedDate)}
                    onClick={() => setIsCalendarOpen(!isCalendarOpen)}
                    className="w-full border-0 border-b-2 border-gray-200 bg-transparent pb-2 text-base font-normal text-foreground transition-colors focus:border-black focus:outline-none font-inter cursor-pointer"
                  />
                  {isCalendarOpen && (
                    <div className="absolute z-50 mt-2 bg-background border border-border rounded-lg shadow-lg p-3">
                      <Calendar
                        mode="single"
                        selected={selectedDate}
                        onSelect={handleDateSelect}
                        captionLayout="dropdown"
                        startMonth={new Date(1920, 0)}
                        endMonth={new Date(new Date().getFullYear() - 13, 11)}
                        defaultMonth={selectedDate || new Date(new Date().getFullYear() - 20, 0, 1)}
                        disabled={(date) => {
                          const maxDate = new Date();
                          maxDate.setFullYear(maxDate.getFullYear() - 13);
                          return date > maxDate || date < new Date(1920, 0, 1);
                        }}
                      />
                    </div>
                  )}
                </div>
                {errors.dob && (
                  <p className="mt-1 text-sm text-red-500">{errors.dob}</p>
                )}
              </div>

              <div className="flex gap-3">
                <Button
                  type="button"
                  onClick={() => setCurrentStep("recovery-codes")}
                  variant="outline"
                  className="flex-1 font-inter font-medium"
                >
                  Zurück
                </Button>
                <Button type="submit" className="flex-1 font-inter font-medium">
                  Weiter
                </Button>
              </div>
            </form>
          )}

          {/* Password Step */}
          {currentStep === "password" && (
            <form onSubmit={handlePasswordSubmit} className="space-y-8">
              <div>
                <label className="block text-foreground text-sm mb-2 font-inter tracking-tighter font-bold">
                  Passwort
                </label>
                <input
                  type="password"
                  placeholder="Erstellen Sie ein sicheres Passwort"
                  value={formData.password}
                  onChange={handleChange("password")}
                  className="w-full border-0 border-b-2 border-gray-200 bg-transparent pb-2 text-base font-normal text-foreground transition-colors focus:border-black focus:outline-none font-inter"
                />
                {errors.password && (
                  <p className="mt-1 text-sm text-red-500">{errors.password}</p>
                )}
              </div>

              <div>
                <label className="block text-foreground text-sm mb-2 font-inter tracking-tighter font-bold">
                  Passwort bestätigen
                </label>
                <input
                  type="password"
                  placeholder="Passwort erneut eingeben"
                  value={formData.confirmPassword}
                  onChange={handleChange("confirmPassword")}
                  className="w-full border-0 border-b-2 border-gray-200 bg-transparent pb-2 text-base font-normal text-foreground transition-colors focus:border-black focus:outline-none font-inter"
                />
                {errors.confirmPassword && (
                  <p className="mt-1 text-sm text-red-500">{errors.confirmPassword}</p>
                )}
              </div>

              <div className="flex gap-3">
                <Button
                  type="button"
                  onClick={() => setCurrentStep("personal-info")}
                  variant="outline"
                  className="flex-1 font-inter font-medium"
                >
                  Zurück
                </Button>
                <Button type="submit" className="flex-1 font-inter font-medium">
                  Konto erstellen
                </Button>
              </div>
            </form>
          )}
        </div>

        {/* Back to Home */}
        {onBackToHome && (
          <div className="mt-6 text-center">
            <Button
              type="button"
              onClick={onBackToHome}
              variant="outline"
              className="w-full font-inter font-medium"
            >
              Zurück zur Startseite
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
