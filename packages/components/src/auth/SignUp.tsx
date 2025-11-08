"use client";

import React, { useState } from "react";
import { Button } from "@repo/ui/button";
import { Input } from "@repo/ui/input";
import { Text } from "@repo/ui/text";
import Link from "next/link";
import type { SignUpProps, SignUpFormData } from "./types";

export function SignUp({
  onSubmit,
  onGoogleSignUp,
  onBackToHome,
}: SignUpProps) {
  const [currentStep, setCurrentStep] = useState(1);
  const totalSteps = 2;

  const [formData, setFormData] = useState<SignUpFormData>({
    firstName: "",
    lastName: "",
    email: "",
    mobile: "",
    password: "",
    confirmPassword: "",
  });

  const [errors, setErrors] = useState<Partial<Record<keyof SignUpFormData, string>>>({});

  const validateStep1 = () => {
    const newErrors: Partial<Record<keyof SignUpFormData, string>> = {};

    if (!formData.firstName.trim()) {
      newErrors.firstName = "Vorname ist erforderlich";
    }

    if (!formData.lastName.trim()) {
      newErrors.lastName = "Nachname ist erforderlich";
    }

    if (!formData.email) {
      newErrors.email = "E-Mail ist erforderlich";
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = "Bitte geben Sie eine gültige E-Mail ein";
    }

    if (!formData.mobile) {
      newErrors.mobile = "Mobilnummer ist erforderlich";
    } else if (!/^[0-9]{10,}$/.test(formData.mobile.replace(/[-\s]/g, ""))) {
      newErrors.mobile = "Bitte geben Sie eine gültige Mobilnummer ein";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const validateStep2 = () => {
    const newErrors: Partial<Record<keyof SignUpFormData, string>> = {};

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

  const handleNext = (e?: React.MouseEvent<HTMLButtonElement>) => {
    e?.preventDefault();
    if (currentStep === 1) {
      if (validateStep1()) {
        setCurrentStep(2);
        setErrors({}); // Clear errors when moving to next step
      }
    }
  };

  const handleBack = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
      setErrors({}); // Clear errors when going back
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (currentStep === 2 && validateStep2()) {
      onSubmit?.(formData);
    }
  };

  const handleChange =
    (field: keyof SignUpFormData) => (e: React.ChangeEvent<HTMLInputElement>) => {
      setFormData((prev) => ({ ...prev, [field]: e.target.value }));
      // Clear error when user starts typing
      if (errors[field]) {
        setErrors((prev) => ({ ...prev, [field]: undefined }));
      }
    };

  const progressPercentage = (currentStep / totalSteps) * 100;

  return (
    <div className="min-h-screen flex items-center justify-center bg-black px-4 py-6">
      <div className="w-full max-w-xs">
        {/* Icon at the top */}
        <div className="flex justify-center mb-4">
          <div className="w-12 h-12 rounded-full bg-neutral-800 flex items-center justify-center">
            <svg
              className="w-6 h-6 text-white"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
              />
            </svg>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mb-4">
          <div className="h-0.5 bg-neutral-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-white transition-all duration-300 ease-out"
              style={{ width: `${progressPercentage}%` }}
            />
          </div>
        </div>

        {/* Main Card */}
        <div className="bg-neutral-900 rounded-xl p-4 border border-neutral-800">
          {/* Heading */}
          <h2 className="text-white text-base font-bold mb-4 leading-tight">
            {currentStep === 1 ? "Konto erstellen" : "Passwort festlegen"}
          </h2>

          {/* Sign Up Form */}
          <form onSubmit={handleSubmit} className="space-y-3">
            {currentStep === 1 && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-neutral-300 text-xs mb-1.5">
                      Vorname
                    </label>
                    <Input
                      type="text"
                      placeholder="Max"
                      value={formData.firstName}
                      onChange={handleChange("firstName")}
                      error={errors.firstName}
                      className="bg-neutral-800 border-neutral-700 text-white placeholder:text-neutral-500 text-sm"
                      size="sm"
                    />
                  </div>

                  <div>
                    <label className="block text-neutral-300 text-xs mb-1.5">
                      Nachname
                    </label>
                    <Input
                      type="text"
                      placeholder="Mustermann"
                      value={formData.lastName}
                      onChange={handleChange("lastName")}
                      error={errors.lastName}
                      className="bg-neutral-800 border-neutral-700 text-white placeholder:text-neutral-500 text-sm"
                      size="sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-neutral-300 text-xs mb-1.5">
                    E-Mail
                  </label>
                  <Input
                    type="email"
                    placeholder="max.mustermann@beispiel.de"
                    value={formData.email}
                    onChange={handleChange("email")}
                    error={errors.email}
                    className="bg-neutral-800 border-neutral-700 text-white placeholder:text-neutral-500 text-sm"
                    size="sm"
                  />
                </div>

                <div>
                  <label className="block text-neutral-300 text-xs mb-1.5">
                    Mobilnummer
                  </label>
                  <Input
                    type="tel"
                    placeholder="+49 (123) 456-7890"
                    value={formData.mobile}
                    onChange={handleChange("mobile")}
                    error={errors.mobile}
                    className="bg-neutral-800 border-neutral-700 text-white placeholder:text-neutral-500 text-sm"
                    size="sm"
                  />
                </div>

                <Button
                  type="button"
                  onClick={handleNext}
                  variant="primary"
                  size="sm"
                  className="w-full mt-3 bg-white text-black hover:bg-neutral-100 text-sm"
                >
                  Weiter →
                </Button>
              </>
            )}

            {currentStep === 2 && (
              <>
                <div>
                  <label className="block text-neutral-300 text-xs mb-1.5">
                    Passwort
                  </label>
                  <Input
                    type="password"
                    placeholder="Erstellen Sie ein sicheres Passwort"
                    value={formData.password}
                    onChange={handleChange("password")}
                    error={errors.password}
                    className="bg-neutral-800 border-neutral-700 text-white placeholder:text-neutral-500 text-sm"
                    size="sm"
                  />
                </div>

                <div>
                  <label className="block text-neutral-300 text-xs mb-1.5">
                    Passwort bestätigen
                  </label>
                  <Input
                    type="password"
                    placeholder="Passwort erneut eingeben"
                    value={formData.confirmPassword}
                    onChange={handleChange("confirmPassword")}
                    error={errors.confirmPassword}
                    className="bg-neutral-800 border-neutral-700 text-white placeholder:text-neutral-500 text-sm"
                    size="sm"
                  />
                </div>

                <div className="flex gap-2 mt-3">
                  <Button
                    type="button"
                    onClick={handleBack}
                    variant="outline"
                    size="sm"
                    className="flex-1 border-neutral-700 text-white hover:bg-neutral-800 text-sm"
                  >
                    ← Zurück
                  </Button>
                  <Button
                    type="submit"
                    variant="primary"
                    size="sm"
                    className="flex-1 bg-white text-black hover:bg-neutral-100 text-sm"
                  >
                    Konto erstellen
                  </Button>
                </div>
              </>
            )}
          </form>

          {/* Divider - Only show on step 1 */}
          {currentStep === 1 && (
            <>
              <div className="relative my-3">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-neutral-700"></div>
                </div>
                <div className="relative flex justify-center text-xs">
                  <span className="px-2 bg-neutral-900 text-neutral-400">
                    Oder fortfahren mit
                  </span>
                </div>
              </div>

              {/* Google Sign Up */}
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="w-full border-neutral-700 text-black bg-white hover:bg-neutral-100 text-sm"
                onClick={onGoogleSignUp}
              >
                <svg className="w-4 h-4 mr-2" viewBox="0 0 24 24">
                  <path
                    fill="currentColor"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="currentColor"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="currentColor"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  />
                  <path
                    fill="currentColor"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  />
                </svg>
                Mit Google registrieren
              </Button>
            </>
          )}

          {/* Sign In Link */}
          <div className="mt-3 text-center">
            <Text className="text-neutral-400 text-xs">
              Bereits ein Konto?{" "}
              <Link
                href="/auth/signin"
                className="text-white hover:text-neutral-200 font-medium transition-colors"
              >
                Anmelden
              </Link>
            </Text>
          </div>
        </div>

        {/* Back to Home - Below the card */}
        {onBackToHome && (
          <div className="mt-4 text-center">
            <Button
              type="button"
              onClick={onBackToHome}
              variant="outline"
              size="sm"
              className="bg-neutral-900 border-neutral-800 text-neutral-400 hover:text-white hover:bg-neutral-800 text-xs"
            >
              Zurück zur Startseite
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
