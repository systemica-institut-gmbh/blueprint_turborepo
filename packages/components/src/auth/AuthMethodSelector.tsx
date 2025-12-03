"use client";

import { useState } from "react";
import { Button } from "@repo/ui/button";
import { Text } from "@repo/ui/text";
import type { AuthMethodSelectorProps, AuthMethod } from "./types";

export function AuthMethodSelector({
  availableMethods,
  onSelectMethod,
  onBack,
  progressPercentage,
}: AuthMethodSelectorProps) {
  const [selectedMethod, setSelectedMethod] = useState<AuthMethod | null>(null);

  const handleContinue = () => {
    if (selectedMethod) {
      onSelectMethod(selectedMethod);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4 py-8">
      <div className="w-full max-w-sm">
        <div className="bg-background rounded-xl p-8 border border-border shadow-sm">
          {/* Progress indicator */}
          {progressPercentage !== undefined && (
            <div className="mb-6">
              <div className="h-1 bg-border rounded-full overflow-hidden">
                <div
                  className="h-full bg-primary transition-all duration-300 ease-out"
                  style={{ width: `${progressPercentage}%` }}
                />
              </div>
            </div>
          )}

          {/* Heading */}
          <h2 className="text-foreground text-2xl font-bold mb-2 leading-tight font-inter tracking-tighter">
            Anmeldemethode wählen
          </h2>
          <Text className="text-muted-foreground text-sm mb-6 font-inter tracking-tighter">
            Wie möchten Sie sich anmelden?
          </Text>

          {/* Method Selection Cards */}
          <div className="space-y-3 mb-6">
            {availableMethods.includes("passkey") && (
              <button
                type="button"
                onClick={() => setSelectedMethod("passkey")}
                className={`w-full p-4 rounded-lg border-2 transition-all text-left ${
                  selectedMethod === "passkey"
                    ? "border-primary bg-primary/5"
                    : "border-border hover:border-primary/50"
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className={`mt-0.5 ${selectedMethod === "passkey" ? "text-primary" : "text-muted-foreground"}`}>
                    <svg
                      className="w-6 h-6"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M12 11c0 3.517-1.009 6.799-2.753 9.571m-3.44-2.04l.054-.09A13.916 13.916 0 008 11a4 4 0 118 0c0 1.017-.07 2.019-.203 3m-2.118 6.844A21.88 21.88 0 0015.171 17m3.839 1.132c.645-2.266.99-4.659.99-7.132A8 8 0 008 4.07M3 15.364c.64-1.319 1-2.8 1-4.364 0-1.457.39-2.823 1.07-4"
                      />
                    </svg>
                  </div>
                  <div className="flex-1">
                    <div className="font-bold text-foreground mb-1 font-inter tracking-tighter">
                      Mit Passkey anmelden
                    </div>
                    <Text className="text-sm text-muted-foreground font-inter tracking-tighter">
                      Verwenden Sie biometrische Daten oder Geräteerkennung
                    </Text>
                  </div>
                  {selectedMethod === "passkey" && (
                    <div className="text-primary">
                      <svg
                        className="w-6 h-6"
                        fill="currentColor"
                        viewBox="0 0 20 20"
                      >
                        <path
                          fillRule="evenodd"
                          d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                          clipRule="evenodd"
                        />
                      </svg>
                    </div>
                  )}
                </div>
              </button>
            )}

            {availableMethods.includes("password") && (
              <button
                type="button"
                onClick={() => setSelectedMethod("password")}
                className={`w-full p-4 rounded-lg border-2 transition-all text-left ${
                  selectedMethod === "password"
                    ? "border-primary bg-primary/5"
                    : "border-border hover:border-primary/50"
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className={`mt-0.5 ${selectedMethod === "password" ? "text-primary" : "text-muted-foreground"}`}>
                    <svg
                      className="w-6 h-6"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                      />
                    </svg>
                  </div>
                  <div className="flex-1">
                    <div className="font-bold text-foreground mb-1 font-inter tracking-tighter">
                      Mit Passwort anmelden
                    </div>
                    <Text className="text-sm text-muted-foreground font-inter tracking-tighter">
                      Geben Sie Ihr Passwort ein
                    </Text>
                  </div>
                  {selectedMethod === "password" && (
                    <div className="text-primary">
                      <svg
                        className="w-6 h-6"
                        fill="currentColor"
                        viewBox="0 0 20 20"
                      >
                        <path
                          fillRule="evenodd"
                          d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                          clipRule="evenodd"
                        />
                      </svg>
                    </div>
                  )}
                </div>
              </button>
            )}
          </div>

          {/* Navigation Buttons */}
          <div className="flex gap-3">
            {onBack && (
              <Button
                type="button"
                onClick={onBack}
                variant="outline"
                className="flex-1 font-inter font-medium"
              >
                Zurück
              </Button>
            )}
            <Button
              type="button"
              onClick={handleContinue}
              disabled={!selectedMethod}
              className="flex-1 font-inter font-medium"
            >
              Fortfahren
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
