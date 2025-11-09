"use client";

import React, { useState } from "react";
import { Button } from "@repo/ui/button";
import { Input } from "@repo/ui/input";
import { Text } from "@repo/ui/text";
import Link from "next/link";
import type { SignInProps } from "./types";

export function SignIn({
  onSubmit,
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
    <div className="min-h-screen flex items-center justify-center bg-background px-4 py-8">
      <div className="w-full max-w-sm">
        {/* Main Card */}
        <div className="bg-background rounded-xl p-8 border border-border shadow-sm">
          {/* Heading */}
          <h2 className="text-foreground text-2xl font-bold mb-6 leading-tight font-inter tracking-tighter">
            Bei Ihrem Konto anmelden
          </h2>

          {/* Sign In Form */}
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-foreground text-sm mb-2 font-inter tracking-tighter">
                E-Mail
              </label>
              <Input
                type="email"
                placeholder="ihre.email@beispiel.de"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                error={errors.email}
                className="font-inter"
              />
            </div>

            <div>
              <label className="block text-foreground text-sm mb-2 font-inter tracking-tighter">
                Passwort
              </label>
              <Input
                type="password"
                placeholder="Ihr Passwort"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                error={errors.password}
                className="font-inter"
              />
            </div>

            <Button
              type="submit"
              className="w-full mt-6 font-inter font-medium"
            >
              Anmelden
            </Button>
          </form>

          {/* Sign Up Link */}
          <div className="mt-6 text-center">
            <Text className="text-muted-foreground text-sm font-inter tracking-tighter">
              Noch kein Konto?{" "}
              <Link
                href="/auth/signup"
                className="text-primary hover:text-primary/80 font-medium transition-colors"
              >
                Registrieren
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
