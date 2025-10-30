import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import { Source_Serif_4 } from 'next/font/google';
import { Header, ThemeProvider } from '@repo/components';
import { CookieBanner } from '@repo/components/cookie';
import { Footer } from "@repo/components";
import { footerConfig } from "@/config/FooterConfig";
import { headerMenus } from "@/config/HeaderConfig";
import Link from 'next/link';
import './globals.css';

const inter = Inter({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700'],
  variable: '--font-inter',
  display: 'swap',
});

const interDisplay = Inter({
  subsets: ['latin'],
  weight: 'variable',
  variable: '--font-inter-display',
  display: 'swap',
  axes: ['opsz'],
});

const sourceSerif4 = Source_Serif_4({
  subsets: ['latin'],
  weight: ['400', '700'],
  variable: '--font-source-serif-4',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Demo App - Blueprint Components',
  description: 'Testing Blueprint header, footer, and cookie components',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${inter.variable} ${interDisplay.variable} ${sourceSerif4.variable} font-inter`} suppressHydrationWarning>
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          {/* <CookieBanner texts={undefined} onAccept={function (): void {
            throw new Error('Function not implemented.');
          } } onDecline={function (): void {
            throw new Error('Function not implemented.');
          } }> */}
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
          {/* </CookieBanner> */}
        </ThemeProvider>
      </body>
    </html>
  );
}