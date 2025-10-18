import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import { Header } from '@repo/components';
import { CookieProvider } from '@/components/CookieProvider';
import { menuItems } from '@/config/menu-config';
import { Footer } from "@repo/components";
import { footerConfig } from "@/config/footer-config";
import './globals.css';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'Demo App - Blueprint Components',
  description: 'Testing Blueprint header, footer, and cookie components',
};
// Newsletter submission handler
async function handleNewsletterSubmit(email: string) {
  "use server";
  
  try {
    console.log("Newsletter subscription:", email);
  } catch (error) {
    console.error("Newsletter subscription error:", error);
    throw error;
  }
}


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
            logo="logo/rotter-kollegen-logo.svg"
            iconLogo="logo/rotter-kollegen.svg"
            menus={menuItems}
            showAuthButtons={true}
            ctaText="Get Started"
            ctaHref="/auth/signup"
            signInText="Sign In"
            signInHref="/auth/signin"
            scrollThreshold={20}
          />
          
          <main className="min-h-screen">
            {children}
          </main>
                  <Footer
          {...footerConfig}
          onNewsletterSubmit={handleNewsletterSubmit}
        />
        </CookieProvider>
      </body>
    </html>
  );
}