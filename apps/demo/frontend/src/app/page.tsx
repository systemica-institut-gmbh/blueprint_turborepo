"use client";

import { Button } from "@repo/ui";
import { H1, H2, Paragraph } from "@repo/ui";
import Link from "next/link";
import { useState } from "react";

export default function HomePage() {
  const [showCookieDemo, setShowCookieDemo] = useState(false);

  const resetCookies = () => {
    localStorage.removeItem("cookieConsent");
    setShowCookieDemo(true);
    // Reload to show banner again
    window.location.reload();
  };

  return (
    <div>
      {/* Hero Section */}
      <section className="bg-gradient-to-b from-background to-background-secondary py-20 md:py-32">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mx-auto text-center">
            <H1 className="mb-6">Welcome to Blueprint Demo</H1>
            {/* <Paragraph size="lg" textColor="secondary" className="mb-8">
              This is a demo app showcasing the reusable header and cookie banner components from @repo/components package.
              Scroll down to see the header transform and cookie banner in action.
            </Paragraph>
            <div className="flex gap-4 justify-center flex-wrap">
              <Button size="lg" asChild>
                <Link href="/products/all">View Products</Link>
              </Button>
              <Button size="lg" variant="outline" asChild>
                <Link href="/about">Learn More</Link>
              </Button>
            </div> */}
          </div>
        </div>
      </section>

      {/* Components Overview */}
      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <H2 className="text-center mb-12">Component Features</H2>
          <div className="grid md:grid-cols-2 gap-8">
            {/* Header Features */}
            <div className="bg-background-secondary rounded-lg p-8">
              <h3 className="text-2xl font-bold mb-4 flex items-center gap-2">
                📋 Header Component
              </h3>
              <ul className="space-y-3">
                <li className="flex items-start gap-2">
                  <span className="text-success">✓</span>
                  <span>Responsive design with mobile sidebar</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-success">✓</span>
                  <span>Multi-level dropdown menus</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-success">✓</span>
                  <span>Scroll effects and animations</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-success">✓</span>
                  <span>Logo transformation on scroll</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-success">✓</span>
                  <span>Fully customizable via props</span>
                </li>
              </ul>
            </div>

            {/* Cookie Banner Features */}
            <div className="bg-background-secondary rounded-lg p-8">
              <h3 className="text-2xl font-bold mb-4 flex items-center gap-2">
                🍪 Cookie Banner Component
              </h3>
              <ul className="space-y-3">
                <li className="flex items-start gap-2">
                  <span className="text-success">✓</span>
                  <span>GDPR compliant cookie consent</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-success">✓</span>
                  <span>Customizable text and styling</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-success">✓</span>
                  <span>Accept, decline, and settings options</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-success">✓</span>
                  <span>Top or bottom positioning</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-success">✓</span>
                  <span>Compact and default variants</span>
                </li>
              </ul>
              <Button
                variant="outline"
                size="sm"
                className="mt-6"
                onClick={resetCookies}
              >
                Reset & Show Cookie Banner
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Cookie Banner Demo */}
      <section className="py-20 bg-background-secondary">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <H2 className="text-center mb-6">Cookie Banner in Action</H2>
          <div className="max-w-2xl mx-auto text-center mb-12">
            <Paragraph textColor="secondary" className="mb-6">
              The cookie banner appears on first visit and remembers your
              choice. It's positioned at the bottom of the page and provides
              clear options for consent management.
            </Paragraph>
            <Paragraph textColor="secondary">
              Click the button above to reset your cookie preference and see the
              banner again. The banner will disappear after you make a choice
              and won't show again until you clear your selection.
            </Paragraph>
          </div>

          <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
            <div className="bg-background border border-border rounded-lg p-6">
              <h4 className="font-semibold mb-3">Default Variant</h4>
              <Paragraph size="sm" textColor="secondary">
                Full-width banner with heading, description, and three action
                buttons (Settings, Decline, Accept)
              </Paragraph>
            </div>
            <div className="bg-background border border-border rounded-lg p-6">
              <h4 className="font-semibold mb-3">Compact Variant</h4>
              <Paragraph size="sm" textColor="secondary">
                Streamlined version with inline layout, perfect for less
                intrusive consent requests
              </Paragraph>
            </div>
          </div>
        </div>
      </section>

      {/* Header Demo Section */}
      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <H2 className="text-center mb-12">Header Scroll Demo</H2>
          <div className="max-w-2xl mx-auto text-center space-y-6">
            <Paragraph textColor="secondary">
              Scroll down to see the header transform:
            </Paragraph>
            <ul className="text-left space-y-3 inline-block">
              <li className="flex items-start gap-2">
                <span className="text-success">✓</span>
                <span>Logo switches from full to icon version</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-success">✓</span>
                <span>Background gets blur effect</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-success">✓</span>
                <span>Shadow appears for better contrast</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-success">✓</span>
                <span>Bottom border adds definition</span>
              </li>
            </ul>
          </div>

          {/* Spacer for scroll effect */}
          <div className="h-screen flex items-center justify-center">
            <div className="text-center">
              <Paragraph size="lg" textColor="muted">
                Keep scrolling... 👇
              </Paragraph>
            </div>
          </div>

          <div className="text-center py-20">
            <H2 className="mb-6">You&apos;ve scrolled!</H2>
            <Paragraph textColor="secondary" className="mb-8">
              Notice how the header has transformed at the top of the page. This
              sticky behavior keeps navigation accessible while you scroll.
            </Paragraph>
            <Button asChild>
              <Link href="#top">Back to Top</Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Component Usage */}
      <section className="py-20 bg-background-secondary">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mx-auto">
            <H2 className="mb-6">Component Usage</H2>

            <h3 className="text-xl font-semibold mb-4">Header Component</h3>
            <div className="bg-background rounded-lg p-6 border border-border overflow-x-auto mb-8">
              <pre className="text-sm">
                <code>
                  {`import { Header } from '@repo/components';
import { menuItems } from '@/config/menu-config';

<Header
  logo="/logo.svg"
  iconLogo="/logo-icon.svg"
  menus={menuItems}
  showAuthButtons={true}
  ctaText="Get Started"
  ctaHref="/auth/signup"
  signInText="Sign In"
  signInHref="/auth/signin"
  scrollThreshold={20}
/>`}
                </code>
              </pre>
            </div>

            <h3 className="text-xl font-semibold mb-4">
              Cookie Banner Component
            </h3>
            <div className="bg-background rounded-lg p-6 border border-border overflow-x-auto">
              <pre className="text-sm">
                <code>
                  {`import { CookieBanner } from '@repo/components/cookie';

<CookieBanner
  texts={{
    heading: "We value your privacy",
    description: "We use cookies...",
    acceptText: "Accept All",
    declineText: "Decline",
    settingsText: "Customize"
  }}
  onAccept={handleAccept}
  onDecline={handleDecline}
  onSettings={handleSettings}
  showSettings={true}
  position="bottom"
  variant="default"
/>`}
                </code>
              </pre>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
