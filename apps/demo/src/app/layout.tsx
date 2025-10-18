import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import { Header } from '@repo/components';
import { CookieProvider } from '@/components/CookieProvider';
import { Footer } from "@repo/components";
import { footerConfig } from "@/config/FooterConfig";
import { headerMenus } from "@/config/HeaderConfig";
import './globals.css';

const inter = Inter({ subsets: ['latin'] });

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
    <html lang="en">
      <body className={inter.className}>
        <CookieProvider>
          <Header
            logo="/logo/rotter-kollegen-logo.svg"
            logoIcon="/logo/rotter-kollegen.svg"
            menus={headerMenus}
          />

          <main className="min-h-screen">
            {children}
          </main>

          <Footer {...footerConfig} />
        </CookieProvider>
      </body>
    </html>
  );
}