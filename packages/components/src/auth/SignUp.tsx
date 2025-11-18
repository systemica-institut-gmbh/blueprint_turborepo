"use client";

import React, { useState, useRef, useEffect } from "react";
import { Button } from "@repo/ui/button";
import { Text } from "@repo/ui/text";
import { Calendar } from "../calendar/Calendar";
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
    dob: "",
    password: "",
    confirmPassword: "",
  });

  const [errors, setErrors] = useState<Partial<Record<keyof SignUpFormData, string>>>({});
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(undefined);
  const calendarRef = useRef<HTMLDivElement>(null);

  // Close calendar when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (calendarRef.current && !calendarRef.current.contains(event.target as Node)) {
        setIsCalendarOpen(false);
      }
    };

    if (isCalendarOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isCalendarOpen]);

  // Format date for display (DD.MM.YYYY - German format)
  const formatDateForDisplay = (date: Date | undefined): string => {
    if (!date) return "";
    const day = date.getDate().toString().padStart(2, "0");
    const month = (date.getMonth() + 1).toString().padStart(2, "0");
    const year = date.getFullYear();
    return `${day}.${month}.${year}`;
  };

  // Handle date selection from calendar
  const handleDateSelect = (date: Date | undefined) => {
    setSelectedDate(date);
    if (date) {
      // Format as YYYY-MM-DD for the form data
      const year = date.getFullYear();
      const month = (date.getMonth() + 1).toString().padStart(2, "0");
      const day = date.getDate().toString().padStart(2, "0");
      const formattedDate = `${year}-${month}-${day}`;

      setFormData((prev) => ({ ...prev, dob: formattedDate }));
      setIsCalendarOpen(false);

      // Clear error when user selects a date
      if (errors.dob) {
        setErrors((prev) => ({ ...prev, dob: undefined }));
      }
    }
  };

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
          {/* Progress indicator */}
          <div className="mb-6">
            <div className="h-1 bg-border rounded-full overflow-hidden">
              <div
                className="h-full bg-primary transition-all duration-300 ease-out"
                style={{ width: `${progressPercentage}%` }}
              />
            </div>
          </div>

          {/* Sign Up Form */}
          <form onSubmit={handleSubmit} className="space-y-8">
            {currentStep === 1 && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-foreground text-sm mb-2 font-inter tracking-tighter font-bold">
                      Vorname
                    </label>
                    <input
                      type="text"
                      placeholder="Max"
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
                      placeholder="Mustermann"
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
                      <div
                        ref={calendarRef}
                        className="absolute z-50 mt-2 bg-background border border-border rounded-lg shadow-lg p-3"
                      >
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
