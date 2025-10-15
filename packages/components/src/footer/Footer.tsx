"use client";

import Link from "next/link";
import Image from "next/image";
import { useState } from "react";
import { Button } from "@repo/ui/button";
import { Text, Paragraph } from "@repo/ui/text";
import { cn } from "@repo/ui/utils";
import type { FooterProps } from "./types";

export function Footer({
  logo = "/assets/images/logo.svg",
  logoAlt = "Company Logo",
  description,
  copyright,
  sections = [],
  socialLinks = [],
  showNewsletter = false,
  newsletterHeading = "Subscribe to our newsletter",
  newsletterDescription = "Get the latest updates and news delivered to your inbox.",
  newsletterButtonText = "Subscribe",
  onNewsletterSubmit,
  className,
  showBorder = true,
}: FooterProps) {
  const [email, setEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleNewsletterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || isSubmitting) return;

    setIsSubmitting(true);
    try {
      await onNewsletterSubmit?.(email);
      setEmail("");
    } catch (error) {
      console.error("Newsletter submission error:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const defaultCopyright = (
    <>
      &copy; {new Date().getFullYear()} All rights reserved.
    </>
  );

  return (
    <footer
      className={cn(
        "bg-background",
        showBorder && "border-t border-border",
        className
      )}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16 lg:py-20">
        {/* Main Footer Content */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-8 lg:gap-12">
          {/* Logo and Description Column */}
          <div className="lg:col-span-4">
            <Link href="/" className="inline-block mb-4">
              <Image
                src={logo}
                width={130}
                height={40}
                alt={logoAlt}
                className="h-10 w-auto"
              />
            </Link>
            
            {description && (
              <Paragraph size="sm" className="mt-4 max-w-sm text-muted-foreground">
                {description}
              </Paragraph>
            )}

            {/* Social Links */}
            {socialLinks.length > 0 && (
              <div className="flex items-center gap-4 mt-6">
                {socialLinks.map((social, index) => (
                  <a
                    key={index}
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-muted-foreground hover:text-primary transition-colors"
                    aria-label={social.name}
                  >
                    {social.icon}
                  </a>
                ))}
              </div>
            )}
          </div>

          {/* Footer Sections */}
          <div
            className={cn(
              "grid grid-cols-2 gap-8",
              showNewsletter ? "lg:col-span-5" : "lg:col-span-8",
              sections.length === 2 && "sm:grid-cols-2",
              sections.length === 3 && "sm:grid-cols-3",
              sections.length >= 4 && "sm:grid-cols-2 lg:grid-cols-4"
            )}
          >
            {sections.map((section, index) => (
              <div key={index}>
                <Text
                  size="sm"
                  weight="semibold"
                  className="mb-4 text-foreground"
                >
                  {section.title}
                </Text>
                <ul className="space-y-3">
                  {section.links.map((link, linkIndex) => (
                    <li key={linkIndex}>
                      <Link
                        href={link.href}
                        className="text-sm text-muted-foreground hover:text-primary transition-colors inline-block"
                      >
                        {link.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          {/* Newsletter Column */}
          {showNewsletter && (
            <div className="lg:col-span-3">
              <Text
                size="sm"
                weight="semibold"
                className="mb-2 text-foreground"
              >
                {newsletterHeading}
              </Text>
              <Paragraph size="sm" className="mb-4 text-muted-foreground">
                {newsletterDescription}
              </Paragraph>
              <form onSubmit={handleNewsletterSubmit} className="space-y-3">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email"
                  className="w-full px-4 py-2 text-sm border border-border rounded-md bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-shadow"
                  required
                  disabled={isSubmitting}
                />
                <Button
                  type="submit"
                  size="sm"
                  className="w-full"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? "Subscribing..." : newsletterButtonText}
                </Button>
              </form>
            </div>
          )}
        </div>

        {/* Bottom Bar */}
        <div className="mt-12 pt-8 border-t border-border">
          <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
            <Text size="sm" className="text-muted-foreground">
              {copyright || defaultCopyright}
            </Text>
            
            {/* Bottom links */}
            <div className="flex items-center gap-6">
              <Link
                href="/privacy"
                className="text-sm text-muted-foreground hover:text-primary transition-colors"
              >
                Privacy Policy
              </Link>
              <Link
                href="/terms"
                className="text-sm text-muted-foreground hover:text-primary transition-colors"
              >
                Terms of Service
              </Link>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}