"use client";

import { useState } from "react";
import { Button } from "@repo/ui/button";
import { Text } from "@repo/ui/text";
import { copyToClipboard, downloadRecoveryCodes } from "./utils/recovery";
import type { RecoveryCodesProps } from "./types";

export function RecoveryCodes({
  codes,
  onConfirm,
  onBack,
}: RecoveryCodesProps) {
  const [confirmed, setConfirmed] = useState(false);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [copiedAll, setCopiedAll] = useState(false);

  const handleCopyCode = async (code: string, index: number) => {
    const success = await copyToClipboard(code);
    if (success) {
      setCopiedIndex(index);
      setTimeout(() => setCopiedIndex(null), 2000);
    }
  };

  const handleCopyAll = async () => {
    const success = await copyToClipboard(codes.join("\n"));
    if (success) {
      setCopiedAll(true);
      setTimeout(() => setCopiedAll(false), 2000);
    }
  };

  const handleDownload = () => {
    downloadRecoveryCodes(codes);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4 py-8">
      <div className="w-full max-w-md">
        <div className="bg-background rounded-xl p-8 border border-border shadow-sm">
          {/* Heading */}
          <h2 className="text-foreground text-2xl font-bold mb-2 leading-tight font-inter tracking-tighter">
            Wiederherstellungscodes speichern
          </h2>
          <Text className="text-muted-foreground text-sm mb-6 font-inter tracking-tighter">
            Bewahren Sie diese Codes sicher auf. Sie benötigen sie, wenn Sie den Zugriff auf Ihr Konto verlieren.
          </Text>

          {/* Warning Box */}
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6">
            <div className="flex gap-2">
              <svg
                className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                />
              </svg>
              <Text className="text-yellow-800 text-sm font-inter">
                Jeder Code kann nur einmal verwendet werden. Speichern Sie sie an einem sicheren Ort.
              </Text>
            </div>
          </div>

          {/* Recovery Codes Grid */}
          <div className="grid grid-cols-2 gap-3 mb-4">
            {codes.map((code, index) => (
              <div
                key={index}
                className="bg-muted rounded-lg p-3 border border-border"
              >
                <div className="flex items-center justify-between">
                  <code className="text-sm font-mono font-medium text-foreground">
                    {code}
                  </code>
                  <button
                    type="button"
                    onClick={() => handleCopyCode(code, index)}
                    className="ml-2 text-primary hover:text-primary/80 transition-colors"
                    title="Kopieren"
                  >
                    {copiedIndex === index ? (
                      <svg
                        className="w-4 h-4"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M5 13l4 4L19 7"
                        />
                      </svg>
                    ) : (
                      <svg
                        className="w-4 h-4"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"
                        />
                      </svg>
                    )}
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Action Buttons */}
          <div className="flex gap-3 mb-6">
            <Button
              type="button"
              onClick={handleCopyAll}
              variant="outline"
              className="flex-1 font-inter font-medium flex items-center justify-center gap-2"
            >
              <svg
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"
                />
              </svg>
              {copiedAll ? "Kopiert!" : "Alle kopieren"}
            </Button>
            <Button
              type="button"
              onClick={handleDownload}
              variant="outline"
              className="flex-1 font-inter font-medium flex items-center justify-center gap-2"
            >
              <svg
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
                />
              </svg>
              Herunterladen
            </Button>
          </div>

          {/* Confirmation Checkbox */}
          <div className="mb-6">
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={confirmed}
                onChange={(e) => setConfirmed(e.target.checked)}
                className="mt-1 w-4 h-4 text-primary border-gray-300 rounded focus:ring-primary"
              />
              <Text className="text-foreground text-sm font-inter tracking-tighter">
                Ich habe meine Wiederherstellungscodes gespeichert und verstehe, dass ich sie brauche, um wieder Zugriff auf mein Konto zu erhalten.
              </Text>
            </label>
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
              onClick={onConfirm}
              disabled={!confirmed}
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
