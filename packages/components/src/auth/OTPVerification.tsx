"use client";

import React, { useState, useEffect } from "react";
import { Button } from "@repo/ui/button";
import { Text } from "@repo/ui/text";
import { RecoveryCode } from "./RecoveryCode";
import type { OTPVerificationProps } from "./types";

export function OTPVerification({
  email,
  onVerify,
  onResend,
  onBack,
  loading = false,
}: OTPVerificationProps) {
  const [otp, setOtp] = useState("");
  const [error, setError] = useState("");
  const [resendTimer, setResendTimer] = useState(60);
  const [canResend, setCanResend] = useState(false);

  useEffect(() => {
    if (resendTimer > 0) {
      const timer = setTimeout(() => setResendTimer(resendTimer - 1), 1000);
      return () => clearTimeout(timer);
    } else {
      setCanResend(true);
    }
  }, [resendTimer]);

  const handleVerify = async () => {
    if (otp.length !== 6) {
      setError("Bitte geben Sie einen 6-stelligen Code ein");
      return;
    }

    setError("");
    try {
      await onVerify(otp);
    } catch (err: any) {
      setError(err.message || "Ungültiger Code. Bitte versuchen Sie es erneut.");
    }
  };

  const handleResend = async () => {
    if (!canResend) return;

    setCanResend(false);
    setResendTimer(60);
    setOtp("");
    setError("");

    try {
      await onResend();
    } catch (err: any) {
      setError(err.message || "Fehler beim Senden des Codes");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4 py-8">
      <div className="w-full max-w-sm">
        <div className="bg-background rounded-xl p-8 border border-border shadow-sm">
          {/* Heading */}
          <h2 className="text-foreground text-2xl font-bold mb-2 leading-tight font-inter tracking-tighter">
            E-Mail verifizieren
          </h2>
          <Text className="text-muted-foreground text-sm mb-6 font-inter tracking-tighter">
            Wir haben einen 6-stelligen Code an
          </Text>
          <Text className="text-foreground text-sm font-medium mb-6 font-inter tracking-tighter">
            {email}
          </Text>

          {/* OTP Input */}
          <div className="mb-6">
            <label className="block text-foreground text-sm mb-3 font-inter tracking-tighter font-bold">
              Code eingeben
            </label>
            <div className="flex justify-center">
              <RecoveryCode
                partition={2}
                lengthPerGroup={3}
                value={otp}
                onChange={setOtp}
                aria-invalid={!!error}
              />
            </div>
            {error && (
              <p className="mt-2 text-sm text-red-500 text-center">{error}</p>
            )}
          </div>

          {/* Resend Link */}
          <div className="text-center mb-6">
            <Text className="text-muted-foreground text-sm font-inter tracking-tighter">
              Code nicht erhalten?{" "}
              {canResend ? (
                <button
                  type="button"
                  onClick={handleResend}
                  className="text-primary hover:text-primary/80 font-medium transition-colors"
                >
                  Erneut senden
                </button>
              ) : (
                <span className="text-muted-foreground">
                  Erneut senden in {resendTimer}s
                </span>
              )}
            </Text>
          </div>

          {/* Buttons */}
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
              onClick={handleVerify}
              disabled={loading || otp.length !== 6}
              className="flex-1 font-inter font-medium"
            >
              {loading ? "Wird überprüft..." : "Verifizieren"}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
