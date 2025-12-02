"use client";

import { CookieBanner } from "@repo/components/cookie";
import { useState, useEffect } from "react";

export function CookieProvider({ children }: { children: React.ReactNode }) {
  const [showBanner, setShowBanner] = useState(false);

  useEffect(() => {
    // Check if user has already made a choice
    const cookieConsent = localStorage.getItem("cookieConsent");
    if (!cookieConsent) {
      setShowBanner(true);
    }
  }, []);

  const handleAccept = () => {
    localStorage.setItem("cookieConsent", "accepted");
    setShowBanner(false);
    console.log("Cookies accepted");
  };

  const handleDecline = () => {
    localStorage.setItem("cookieConsent", "declined");
    setShowBanner(false);
    console.log("Cookies declined");
  };

  const handleSettings = () => {
    console.log("Open cookie settings");
    // You can add a modal or navigate to settings page
  };

  return (
    <>
      {children}
      {showBanner && (
        <CookieBanner
          texts={{
            heading: "We value your privacy",
            description:
              "We use cookies to enhance your browsing experience, serve personalized content, and analyze our traffic. By clicking 'Accept', you consent to our use of cookies.",
            acceptText: "Accept All",
            declineText: "Decline",
            settingsText: "Customize",
          }}
          onAccept={handleAccept}
          onDecline={handleDecline}
          onSettings={handleSettings}
          showSettings={true}
          position="bottom"
          variant="default"
        />
      )}
    </>
  );
}
