"use client";

import Link from "next/link";
import Image from "next/image";
import { Text, Paragraph } from "@repo/ui/text";
import { cn } from "@repo/ui/utils";
import type { FooterProps } from "./types";

export function Footer({
  logo = "/assets/images/logo.svg",
  logoAlt = "Company Logo",
  description,
  sections = [],
  className,
  showBorder = true,
}: FooterProps) {
  return (
    <footer
      className={cn(
        "bg-background",
        showBorder && "border-t border-border",
        className
      )}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16 lg:py-20">
        {/* Main Footer Content - 12 Column Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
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
              <Paragraph size="sm" className="mt-4 text-muted-foreground ml-2 lg:ml-0">
                {description}
              </Paragraph>
            )}
          </div>

          {/* Footer Sections */}
          <div className="lg:col-span-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 ml-2 lg:ml-0">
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
        </div>
      </div>
    </footer>
  );
}