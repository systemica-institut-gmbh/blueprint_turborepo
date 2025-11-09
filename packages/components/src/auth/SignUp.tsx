"use client";

import React, { useState } from "react";
import { Button } from "@repo/ui/button";
import { Input } from "@repo/ui/input";
import { Text } from "@repo/ui/text";
import Link from "next/link";
import type { SignUpProps, SignUpFormData } from "./types";

export function SignUp({
  onSubmit,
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
    <div className="min-h-screen flex items-center justify-center bg-background px-4 py-8">
      <div className="w-full max-w-sm">
        {/* Main Card */}
        <div className="bg-background rounded-xl p-8 border border-border shadow-sm">
          {/* Heading */}
          <h2 className="text-foreground text-2xl font-bold mb-6 leading-tight font-inter tracking-tighter">
            {currentStep === 1 ? "Konto erstellen" : "Passwort festlegen"}
          </h2>

          {/* Progress indicator */}
          <div className="mb-6">
            <div className="flex items-center justify-between mb-2">
              <Text className="text-muted-foreground text-sm font-inter tracking-tighter">
                Schritt {currentStep} von {totalSteps}
              </Text>
              <Text className="text-muted-foreground text-sm font-inter tracking-tighter">
                {progressPercentage}%
              </Text>
            </div>
            <div className="h-1 bg-border rounded-full overflow-hidden">
              <div
                className="h-full bg-primary transition-all duration-300 ease-out"
                style={{ width: `${progressPercentage}%` }}
              />
            </div>
          </div>

          {/* Sign Up Form */}
          <form onSubmit={handleSubmit} className="space-y-5">
            {currentStep === 1 && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-foreground text-sm mb-2 font-inter tracking-tighter">
                      Vorname
                    </label>
                    <Input
                      type="text"
                      placeholder="Max"
                      value={formData.firstName}
                      onChange={handleChange("firstName")}
                      error={errors.firstName}
                      className="font-inter"
                    />
                  </div>

                  <div>
                    <label className="block text-foreground text-sm mb-2 font-inter tracking-tighter">
                      Nachname
                    </label>
                    <Input
                      type="text"
                      placeholder="Mustermann"
                      value={formData.lastName}
                      onChange={handleChange("lastName")}
                      error={errors.lastName}
                      className="font-inter"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-foreground text-sm mb-2 font-inter tracking-tighter">
                    E-Mail
                  </label>
                  <Input
                    type="email"
                    placeholder="max.mustermann@beispiel.de"
                    value={formData.email}
                    onChange={handleChange("email")}
                    error={errors.email}
                    className="font-inter"
                  />
                </div>

                <div>
                  <label className="block text-foreground text-sm mb-2 font-inter tracking-tighter">
                    Mobilnummer
                  </label>
                  <Input
                    type="tel"
                    placeholder="+49 (123) 456-7890"
                    value={formData.mobile}
                    onChange={handleChange("mobile")}
                    error={errors.mobile}
                    className="font-inter"
                  />
                </div>

                <Button
                  type="button"
                  onClick={handleNext}
                  className="w-full mt-6 font-inter font-medium"
                >
                  Weiter
                </Button>
              </>
            )}

            {currentStep === 2 && (
              <>
                <div>
                  <label className="block text-foreground text-sm mb-2 font-inter tracking-tighter">
                    Passwort
                  </label>
                  <Input
                    type="password"
                    placeholder="Erstellen Sie ein sicheres Passwort"
                    value={formData.password}
                    onChange={handleChange("password")}
                    error={errors.password}
                    className="font-inter"
                  />
                </div>

                <div>
                  <label className="block text-foreground text-sm mb-2 font-inter tracking-tighter">
                    Passwort bestätigen
                  </label>
                  <Input
                    type="password"
                    placeholder="Passwort erneut eingeben"
                    value={formData.confirmPassword}
                    onChange={handleChange("confirmPassword")}
                    error={errors.confirmPassword}
                    className="font-inter"
                  />
                </div>

                <div className="flex gap-3 mt-6">
                  <Button
                    type="button"
                    onClick={handleBack}
                    variant="outline"
                    className="flex-1 font-inter font-medium"
                  >
                    Zurück
                  </Button>
                  <Button
                    type="submit"
                    className="flex-1 font-inter font-medium"
                  >
                    Konto erstellen
                  </Button>
                </div>
              </>
            )}
          </form>

          {/* Sign In Link */}
          <div className="mt-6 text-center">
            <Text className="text-muted-foreground text-sm font-inter tracking-tighter">
              Bereits ein Konto?{" "}
              <Link
                href="/auth/signin"
                className="text-primary hover:text-primary/80 font-medium transition-colors"
              >
                Anmelden
              </Link>
            </Text>
          </div>
        </div>

        {/* Back to Home - Below the card */}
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
