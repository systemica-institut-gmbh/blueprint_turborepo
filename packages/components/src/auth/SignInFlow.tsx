"use client";

import { useState } from "react";
import { Button } from "@repo/ui/button";
import { Text } from "@repo/ui/text";
import Link from "next/link";
import { AuthMethodSelector } from "./AuthMethodSelector";
import { PasskeyButton } from "./PasskeyButton";
import { getPasskey, prepareRequestOptions } from "./utils/webauthn";
import type { SignInFlowProps, SignInStep, AuthMethod } from "./types";

export function SignInFlow({
  onComplete,
  onBackToHome,
  onSubmitEmail,
  onPasswordSignin,
  onPasskeySignin,
  onGetSigninOptions,
}: SignInFlowProps) {
  const [currentStep, setCurrentStep] = useState<SignInStep>("email");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [availableMethods, setAvailableMethods] = useState<AuthMethod[]>([]);
  const [selectedMethod, setSelectedMethod] = useState<AuthMethod | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  const validateEmail = () => {
    const newErrors: Record<string, string> = {};
    if (!email) {
      newErrors.email = "E-Mail ist erforderlich";
    } else if (!/\S+@\S+\.\S+/.test(email)) {
      newErrors.email = "Bitte geben Sie eine gültige E-Mail ein";
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateEmail()) return;

    setLoading(true);
    setErrors({});

    try {
      const methods = await onSubmitEmail(email);
      setAvailableMethods(methods);

      // If only one method available, go directly to that method
      if (methods.length === 1) {
        setSelectedMethod(methods[0]);
        setCurrentStep(methods[0] as SignInStep);
      } else {
        setCurrentStep("auth-method");
      }
    } catch (error: any) {
      setErrors({ email: error.message || "E-Mail nicht gefunden" });
    } finally {
      setLoading(false);
    }
  };

  const handleMethodSelect = (method: AuthMethod) => {
    setSelectedMethod(method);
    setCurrentStep(method as SignInStep);
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!password) {
      setErrors({ password: "Passwort ist erforderlich" });
      return;
    }

    setLoading(true);
    setErrors({});

    try {
      await onPasswordSignin(password);
      onComplete({ email, authMethod: "password" });
    } catch (error: any) {
      setErrors({ password: error.message || "Ungültiges Passwort" });
    } finally {
      setLoading(false);
    }
  };

  const handlePasskeySignin = async () => {
    if (!onGetSigninOptions || !onPasskeySignin) {
      setErrors({ passkey: "Passkey-Anmeldung ist nicht konfiguriert" });
      return;
    }

    setLoading(true);
    setErrors({});

    try {
      // Get signin options from server
      const options = await onGetSigninOptions();

      // Prepare options for WebAuthn API
      const preparedOptions = prepareRequestOptions(options);

      // Get passkey (will use mock if WebAuthn is not available)
      const passkeyResponse = await getPasskey(preparedOptions);

      // Submit to server
      await onPasskeySignin(passkeyResponse);

      onComplete({ email, authMethod: "passkey" });
    } catch (error: any) {
      setErrors({ passkey: error.message || "Passkey-Authentifizierung fehlgeschlagen" });
    } finally {
      setLoading(false);
    }
  };

  // Render auth method selector
  if (currentStep === "auth-method") {
    return (
      <AuthMethodSelector
        availableMethods={availableMethods}
        onSelectMethod={handleMethodSelect}
        onBack={() => setCurrentStep("email")}
      />
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4 py-8">
      <div className="w-full max-w-sm">
        <div className="bg-background rounded-xl p-8 border border-border shadow-sm">
          {/* Heading */}
          <h2 className="text-foreground text-2xl font-bold mb-6 leading-tight font-inter tracking-tighter">
            {currentStep === "email" && "Bei Ihrem Konto anmelden"}
            {currentStep === "password" && "Passwort eingeben"}
            {currentStep === "passkey" && "Mit Passkey anmelden"}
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
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (errors.email) {
                      setErrors((prev) => ({ ...prev, email: "" }));
                    }
                  }}
                  className="w-full border-0 border-b-2 border-gray-200 bg-transparent pb-2 text-base font-normal text-foreground transition-colors focus:border-black focus:outline-none font-inter"
                />
                {errors.email && (
                  <p className="mt-1 text-sm text-red-500">{errors.email}</p>
                )}
              </div>

              <Button
                type="submit"
                disabled={loading}
                className="w-full mt-6 font-inter font-medium"
              >
                {loading ? "Wird geladen..." : "Weiter"}
              </Button>
            </form>
          )}

          {/* Password Step */}
          {currentStep === "password" && (
            <form onSubmit={handlePasswordSubmit} className="space-y-8">
              <div>
                <label className="block text-foreground text-sm mb-2 font-inter tracking-tighter font-bold">
                  E-Mail
                </label>
                <input
                  type="email"
                  value={email}
                  disabled
                  className="w-full border-0 border-b-2 border-gray-200 bg-muted pb-2 text-base font-normal text-muted-foreground transition-colors font-inter cursor-not-allowed"
                />
              </div>

              <div>
                <label className="block text-foreground text-sm mb-2 font-inter tracking-tighter font-bold">
                  Passwort
                </label>
                <input
                  type="password"
                  placeholder="Ihr Passwort"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (errors.password) {
                      setErrors((prev) => ({ ...prev, password: "" }));
                    }
                  }}
                  className="w-full border-0 border-b-2 border-gray-200 bg-transparent pb-2 text-base font-normal text-foreground transition-colors focus:border-black focus:outline-none font-inter"
                />
                {errors.password && (
                  <p className="mt-1 text-sm text-red-500">{errors.password}</p>
                )}
              </div>

              <div className="flex gap-3">
                <Button
                  type="button"
                  onClick={() => {
                    if (availableMethods.length > 1) {
                      setCurrentStep("auth-method");
                    } else {
                      setCurrentStep("email");
                    }
                  }}
                  variant="outline"
                  className="flex-1 font-inter font-medium"
                >
                  Zurück
                </Button>
                <Button
                  type="submit"
                  disabled={loading}
                  className="flex-1 font-inter font-medium"
                >
                  {loading ? "Wird angemeldet..." : "Anmelden"}
                </Button>
              </div>

              {/* Option to use passkey if available */}
              {availableMethods.includes("passkey") && (
                <div className="text-center pt-4 border-t border-border">
                  <button
                    type="button"
                    onClick={() => setCurrentStep("passkey")}
                    className="text-sm text-primary hover:text-primary/80 font-medium transition-colors font-inter"
                  >
                    Stattdessen Passkey verwenden →
                  </button>
                </div>
              )}
            </form>
          )}

          {/* Passkey Step */}
          {currentStep === "passkey" && (
            <div className="space-y-6">
              <div>
                <label className="block text-foreground text-sm mb-2 font-inter tracking-tighter font-bold">
                  E-Mail
                </label>
                <input
                  type="email"
                  value={email}
                  disabled
                  className="w-full border-0 border-b-2 border-gray-200 bg-muted pb-2 text-base font-normal text-muted-foreground transition-colors font-inter cursor-not-allowed"
                />
              </div>

              <div className="bg-muted rounded-lg p-4 border border-border">
                <Text className="text-foreground text-sm font-inter tracking-tighter">
                  Folgen Sie der Aufforderung Ihres Geräts, um sich mit Ihrem Passkey zu authentifizieren
                </Text>
              </div>

              {errors.passkey && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                  <Text className="text-red-800 text-sm font-inter">
                    {errors.passkey}
                  </Text>
                </div>
              )}

              <PasskeyButton
                onClick={handlePasskeySignin}
                loading={loading}
                text="Mit Passkey authentifizieren"
              />

              <Button
                type="button"
                onClick={() => {
                  if (availableMethods.length > 1) {
                    setCurrentStep("auth-method");
                  } else {
                    setCurrentStep("email");
                  }
                }}
                variant="outline"
                className="w-full font-inter font-medium"
              >
                Zurück
              </Button>

              {/* Option to use password if available */}
              {availableMethods.includes("password") && (
                <div className="text-center pt-4 border-t border-border">
                  <button
                    type="button"
                    onClick={() => setCurrentStep("password")}
                    className="text-sm text-primary hover:text-primary/80 font-medium transition-colors font-inter"
                  >
                    Stattdessen Passwort verwenden →
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Sign Up Link */}
          {currentStep === "email" && (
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
