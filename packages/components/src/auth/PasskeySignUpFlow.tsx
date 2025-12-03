"use client";

import { useState } from "react";
import { Button } from "@repo/ui/button";
import { Text } from "@repo/ui/text";
import { Calendar } from "../calendar/Calendar";
import { PasskeyButton } from "./PasskeyButton";
import { RecoveryCodes } from "./RecoveryCodes";
import { createPasskey, prepareCreationOptions } from "./utils/webauthn";
import type { PasskeySignUpFlowProps, PasskeySignUpStep } from "./types";

export function PasskeySignUpFlow({
  onComplete,
  onBackToHome,
  onGetSignupOptions,
}: PasskeySignUpFlowProps) {
  const [currentStep, setCurrentStep] = useState<PasskeySignUpStep>("personal-info");
  const [formData, setFormData] = useState({
    email: "",
    firstName: "",
    lastName: "",
    dob: "",
    passkeyResponse: null as any,
    recoveryCodes: [] as string[],
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(undefined);
  const [loading, setLoading] = useState(false);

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

  const validatePersonalInfo = () => {
    const newErrors: Record<string, string> = {};
    if (!formData.email) {
      newErrors.email = "E-Mail ist erforderlich";
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = "Bitte geben Sie eine gültige E-Mail ein";
    }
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

  const handlePersonalInfoSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (validatePersonalInfo()) {
      setCurrentStep("create-passkey");
    }
  };

  const handleCreatePasskey = async () => {
    setLoading(true);
    setErrors({});

    try {
      // Get signup options from server
      const options = await onGetSignupOptions({
        email: formData.email,
        firstName: formData.firstName,
        lastName: formData.lastName,
      });

      // Prepare options for WebAuthn API
      const preparedOptions = prepareCreationOptions(options);

      // Create passkey (will use mock if WebAuthn is not available)
      const passkeyResponse = await createPasskey(preparedOptions, formData.email);

      setFormData((prev) => ({ ...prev, passkeyResponse }));

      // Get recovery codes from API
      const API_URL = typeof window !== 'undefined'
        ? (window as any).NEXT_PUBLIC_API_URL || 'http://localhost:4000'
        : 'http://localhost:4000';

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
      setErrors({ passkey: error.message || "Fehler beim Erstellen des Passkeys" });
    } finally {
      setLoading(false);
    }
  };

  const handleRecoveryCodesConfirm = () => {
    onComplete?.(formData);
    setCurrentStep("complete");
  };

  const getProgressPercentage = () => {
    const steps: PasskeySignUpStep[] = ["personal-info", "create-passkey", "recovery-codes", "complete"];
    const currentIndex = steps.indexOf(currentStep);
    return ((currentIndex + 1) / steps.length) * 100;
  };

  // Render recovery codes step
  if (currentStep === "recovery-codes") {
    return (
      <RecoveryCodes
        codes={formData.recoveryCodes}
        onConfirm={handleRecoveryCodesConfirm}
        onBack={() => setCurrentStep("create-passkey")}
      />
    );
  }

  // Render complete step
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
              Passkey erfolgreich erstellt!
            </h2>
            <Text className="text-muted-foreground text-sm mb-6 font-inter tracking-tighter">
              Ihr Konto wurde eingerichtet. Sie können sich jetzt mit Ihrem Passkey anmelden.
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
            {currentStep === "personal-info" && "Konto erstellen"}
            {currentStep === "create-passkey" && "Passkey einrichten"}
          </h2>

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

              <div>
                <label className="block text-foreground text-sm mb-2 font-inter tracking-tighter font-bold">
                  E-Mail
                </label>
                <input
                  type="email"
                  placeholder="max.mustermann@beispiel.de"
                  value={formData.email}
                  onChange={handleChange("email")}
                  className="w-full border-0 border-b-2 border-gray-200 bg-transparent pb-2 text-base font-normal text-foreground transition-colors focus:border-black focus:outline-none font-inter"
                />
                {errors.email && (
                  <p className="mt-1 text-sm text-red-500">{errors.email}</p>
                )}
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

              <Button type="submit" className="w-full mt-6 font-inter font-medium">
                Weiter
              </Button>
            </form>
          )}

          {/* Create Passkey Step */}
          {currentStep === "create-passkey" && (
            <div className="space-y-6">
              <div className="bg-muted rounded-lg p-4 border border-border">
                <Text className="text-foreground text-sm mb-3 font-inter tracking-tighter">
                  Ihr Gerät wird Sie auffordern, einen Passkey mit einem der folgenden Verfahren zu erstellen:
                </Text>
                <ul className="space-y-2 text-sm text-muted-foreground font-inter">
                  <li className="flex items-start gap-2">
                    <span className="text-primary mt-1">•</span>
                    Face ID / Touch ID (Apple)
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-primary mt-1">•</span>
                    Windows Hello (Microsoft)
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-primary mt-1">•</span>
                    Biometrische Authentifizierung (Android)
                  </li>
                </ul>
              </div>

              {errors.passkey && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                  <Text className="text-red-800 text-sm font-inter">
                    {errors.passkey}
                  </Text>
                </div>
              )}

              <PasskeyButton
                onClick={handleCreatePasskey}
                loading={loading}
                text="Passkey erstellen"
              />

              <Button
                type="button"
                onClick={() => setCurrentStep("personal-info")}
                variant="outline"
                className="w-full font-inter font-medium"
              >
                Zurück
              </Button>
            </div>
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
