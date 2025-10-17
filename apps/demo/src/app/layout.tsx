import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import { Header } from '@repo/components';
import { CookieProvider } from '@/components/CookieProvider';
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

// Header menu items
const menus = [
  {
    name: "Home",
    href: "/",
  },
  {
    name: "Products",
    columns: [
      {
        title: "Explore Products",
        variant: "feature",
        main: [
          { name: "View All Products", href: "/products/all" },
          { name: "Product Category 1", href: "/products/category-1" },
          { name: "Product Category 2", href: "/products/category-2" },
          { name: "Product Category 3", href: "/products/category-3" },
          { name: "Featured Products", href: "/products/featured" },
          { name: "Special Editions", href: "/products/special" },
        ],
        bottom: [
          { name: "Compare Products", href: "/products/compare" },
          { name: "Why Choose Our Products", href: "/products/why" },
        ],
      },
      {
        title: "Shop Products",
        main: [
          { name: "Shop All", href: "/shop" },
          { name: "Product Customization", href: "/shop/customize" },
          { name: "Accessories", href: "/shop/accessories" },
          { name: "Product Add-ons", href: "/shop/add-ons" },
          { name: "Trade-In Program", href: "/trade-in" },
          { name: "Financing Options", href: "/financing" },
        ],
      },
      {
        title: "Product Support",
        main: [
          { name: "Product Help Center", href: "/support" },
          { name: "Premium Care", href: "/premium-care" },
          { name: "Software Updates", href: "/updates" },
          { name: "For Family Use", href: "/family" },
          { name: "Compatible Apps", href: "/apps" },
          { name: "Membership Benefits", href: "/membership" },
        ],
      },
    ],
  },
];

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
            menus={menus}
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
