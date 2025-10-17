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

// Header menu items - expanded with more options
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
  {
    name: "Services",
    columns: [
      {
        title: "Our Services",
        main: [
          { name: "Consulting", href: "/services/consulting" },
          { name: "Implementation", href: "/services/implementation" },
          { name: "Training", href: "/services/training" },
          { name: "Support Plans", href: "/services/support" },
        ],
      },
      {
        title: "Solutions",
        main: [
          { name: "For Business", href: "/solutions/business" },
          { name: "For Enterprise", href: "/solutions/enterprise" },
          { name: "For Education", href: "/solutions/education" },
          { name: "For Healthcare", href: "/solutions/healthcare" },
        ],
      },
    ],
  },
  {
    name: "Resources",
    columns: [
      {
        title: "Learn",
        main: [
          { name: "Documentation", href: "/docs" },
          { name: "Tutorials", href: "/tutorials" },
          { name: "Blog", href: "/blog" },
          { name: "Case Studies", href: "/case-studies" },
          { name: "Webinars", href: "/webinars" },
        ],
      },
      {
        title: "Community",
        main: [
          { name: "Forums", href: "/forums" },
          { name: "Events", href: "/events" },
          { name: "Developer Portal", href: "/developers" },
          { name: "Partner Program", href: "/partners" },
        ],
      },
    ],
  },
  {
    name: "Pricing",
    href: "/pricing",
  },
  {
    name: "About",
    columns: [
      {
        title: "Company",
        main: [
          { name: "About Us", href: "/about" },
          { name: "Careers", href: "/careers" },
          { name: "Press", href: "/press" },
          { name: "Contact", href: "/contact" },
        ],
      },
      {
        title: "Legal",
        main: [
          { name: "Privacy Policy", href: "/privacy" },
          { name: "Terms of Service", href: "/terms" },
          { name: "Cookie Policy", href: "/cookies" },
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
            logoIcon="/logo/rotter-kollegen-favicon.svg"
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