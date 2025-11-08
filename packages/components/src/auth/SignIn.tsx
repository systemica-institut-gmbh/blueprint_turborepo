"use client";

import React, { useState } from "react";
import { Button } from "@repo/ui/button";
import { Input } from "@repo/ui/input";
import { Text } from "@repo/ui/text";
import Link from "next/link";
import type { SignInProps } from "./types";

export function SignIn({
  onSubmit,
  onGoogleSignIn,
  onBackToHome,
}: SignInProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});

  const validateForm = () => {
    const newErrors: { email?: string; password?: string } = {};

    if (!email) {
      newErrors.email = "E-Mail ist erforderlich";
    } else if (!/\S+@\S+\.\S+/.test(email)) {
      newErrors.email = "Bitte geben Sie eine gültige E-Mail ein";
    }

    if (!password) {
      newErrors.password = "Passwort ist erforderlich";
    } else if (password.length < 6) {
      newErrors.password = "Passwort muss mindestens 6 Zeichen lang sein";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (validateForm()) {
      onSubmit?.(email, password);
    }
  };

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
              style={{ width: "33%" }}
            />
          </div>
        </div>

        {/* Main Card */}
        <div className="bg-neutral-900 rounded-xl p-4 border border-neutral-800">
          {/* Heading */}
          <h2 className="text-white text-base font-bold mb-4 leading-tight">
            Bei Ihrem Konto anmelden
          </h2>

          {/* Sign In Form */}
          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <label className="block text-neutral-300 text-xs mb-1.5">
                E-Mail
              </label>
              <Input
                type="email"
                placeholder="ihre.email@beispiel.de"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                error={errors.email}
                className="bg-neutral-800 border-neutral-700 text-white placeholder:text-neutral-500 text-sm"
                size="sm"
              />
            </div>

            <div>
              <label className="block text-neutral-300 text-xs mb-1.5">
                Passwort
              </label>
              <Input
                type="password"
                placeholder="Ihr Passwort"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                error={errors.password}
                className="bg-neutral-800 border-neutral-700 text-white placeholder:text-neutral-500 text-sm"
                size="sm"
              />
            </div>

            <div className="flex items-center justify-between">
              <Link
                href="/auth/forgot-password"
                className="text-xs text-neutral-400 hover:text-white transition-colors"
              >
                Passwort vergessen?
              </Link>
            </div>

            <Button
              type="submit"
              variant="primary"
              size="sm"
              className="w-full mt-3 bg-white text-black hover:bg-neutral-100 text-sm"
            >
              Anmelden →
            </Button>
          </form>

          {/* Divider */}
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

          {/* Google Sign In */}
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="w-full border-neutral-700 text-black bg-white hover:bg-neutral-100 text-sm"
            onClick={onGoogleSignIn}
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
            Mit Google anmelden
          </Button>

          {/* Sign Up Link */}
          <div className="mt-3 text-center">
            <Text className="text-neutral-400 text-xs">
              Noch kein Konto?{" "}
              <Link
                href="/auth/signup"
                className="text-white hover:text-neutral-200 font-medium transition-colors"
              >
                Registrieren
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
