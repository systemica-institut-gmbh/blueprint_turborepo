"use client";

import { useRouter } from "next/navigation";
import { Button } from "@repo/ui/button";
import { Text } from "@repo/ui/text";
import Link from "next/link";

export default function SignUpPage() {
  const router = useRouter();

  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4 py-8">
      <div className="w-full max-w-sm">
        <div className="bg-background rounded-xl p-8 border border-border shadow-sm">
          {/* Progress indicator */}
          <div className="mb-6">
            <div className="h-1 bg-border rounded-full overflow-hidden">
              <div
                className="h-full bg-primary transition-all duration-300 ease-out"
                style={{ width: "10%" }}
              />
            </div>
          </div>

          {/* Heading */}
          <h2 className="text-foreground text-2xl font-bold mb-2 leading-tight font-inter tracking-tighter">
            Konto erstellen
          </h2>
          <Text className="text-muted-foreground text-sm mb-6 font-inter tracking-tighter">
            Wählen Sie, wie Sie sich anmelden möchten
          </Text>

          {/* Signup Method Cards */}
          <div className="space-y-3 mb-6">
            {/* Passkey Signup */}
            <button
              type="button"
              onClick={() => router.push("/auth/signup/passkey")}
              className="w-full p-4 rounded-lg border-2 border-border hover:border-primary/50 transition-all text-left group"
            >
              <div className="flex items-start gap-3">
                <div className="text-muted-foreground group-hover:text-primary transition-colors mt-0.5">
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
                    Mit Passkey registrieren
                  </div>
                  <div className="mt-2 flex items-center gap-1">
                    <span className="inline-block px-2 py-0.5 bg-green-100 text-green-800 text-xs font-medium rounded">
                      Empfohlen
                    </span>
                    <span className="inline-block px-2 py-0.5 bg-blue-100 text-blue-800 text-xs font-medium rounded">
                      Kein Passwort
                    </span>
                  </div>
                </div>
                <div className="text-muted-foreground">
                  <svg
                    className="w-5 h-5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M9 5l7 7-7 7"
                    />
                  </svg>
                </div>
              </div>
            </button>

            {/* Password Signup */}
            <button
              type="button"
              onClick={() => router.push("/auth/signup/password")}
              className="w-full p-4 rounded-lg border-2 border-border hover:border-primary/50 transition-all text-left group"
            >
              <div className="flex items-start gap-3">
                <div className="text-muted-foreground group-hover:text-primary transition-colors mt-0.5">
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
                    Mit Passwort registrieren
                  </div>
                </div>
                <div className="text-muted-foreground">
                  <svg
                    className="w-5 h-5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M9 5l7 7-7 7"
                    />
                  </svg>
                </div>
              </div>
            </button>
          </div>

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

        {/* Back to Home */}
        <div className="mt-6 text-center">
          <Button
            type="button"
            onClick={() => router.push("/")}
            variant="outline"
            className="w-full font-inter font-medium"
          >
            Zurück zur Startseite
          </Button>
        </div>
      </div>
    </div>
  );
}
