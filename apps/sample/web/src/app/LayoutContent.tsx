'use client';

import { Header } from '@repo/components';
import { Footer } from "@repo/components";
import { footerConfig } from "../config/FooterConfig";
import { headerMenus } from "../config/HeaderConfig";
import Link from 'next/link';
import { usePathname } from 'next/navigation';

export function LayoutContent({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  // Pages that should not show header/footer (only auth pages)
  const hideHeaderFooter = pathname?.startsWith('/auth/');

  if (hideHeaderFooter) {
    return <main className="min-h-screen relative">{children}</main>;
  }

  return (
    <>
      <Header
        logo="/logo/rotter-kollegen-logo.svg"
        logoIcon="/logo/rotter-kollegen.svg"
        menus={headerMenus}
        className="text-foreground"
        showCta={true}
        ctaContent={
          <>
            Get started with our complete design system.{" "}
            <Link href="/docs">View Documentation</Link>
            {" "}or{" "}
            <Link href="/contact">Contact Us</Link>
          </>
        }
      />

      <main className="min-h-screen relative">
        {children}
      </main>

      <Footer {...footerConfig} />
    </>
  );
}
