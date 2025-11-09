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
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 md:py-10 lg:py-12">
        {/* Main Footer Content - 12 Column Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-8">
          {/* Logo and Description Column */}
          <div className="lg:col-span-4">
            <Link href="/" className="inline-block mb-2">
              <Image
                src={logo}
                width={130}
                height={40}
                alt={logoAlt}
                className="h-8 w-auto"
              />
            </Link>

            {description && (
              <Paragraph size="sm" className="mt-2 text-muted-foreground ml-2 lg:ml-0 font-inter tracking-tighter">
                {description}
              </Paragraph>
            )}
          </div>

          {/* Footer Sections - 2 columns on mobile, 2 columns on tablet, 4 columns on desktop */}
          <div className="lg:col-span-8 grid grid-cols-2 md:grid-cols-2 lg:grid-cols-4 gap-x-4 gap-y-8 lg:gap-x-6 lg:gap-y-6 ml-2 lg:ml-0 font-inter">
            {sections.map((section, index) => (
              <div key={index}>
                <Text
                  size="sm"
                  weight="semibold"
                  className="mb-2 text-foreground tracking-tighter"
                >
                  {section.title}
                </Text>
                <ul className="space-y-1.5">
                  {section.links.map((link, linkIndex) => (
                    <li key={linkIndex}>
                      <Link
                        href={link.href}
                        className="text-sm text-muted-foreground hover:text-primary transition-colors inline-block tracking-tighter"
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