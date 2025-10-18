import type { MenuItem } from '@repo/components';
import { Package, Settings, Users, FileText, Mail, Phone } from 'lucide-react';

export const menuItems: MenuItem[] = [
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
          { 
            name: "View All Products", 
            href: "/products/all",
            description: "Browse our complete catalog",
          },
          { 
            name: "Product Category 1", 
            href: "/products/category-1",
            description: "Premium solutions",
          },
          { 
            name: "Product Category 2", 
            href: "/products/category-2",
            description: "Business packages",
          },
          { 
            name: "Product Category 3", 
            href: "/products/category-3",
            description: "Enterprise tools",
          },
          { 
            name: "Featured Products", 
            href: "/products/featured",
          },
          { 
            name: "Special Editions", 
            href: "/products/special",
          },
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
          { name: "Support & Maintenance", href: "/services/support" },
          { name: "Training", href: "/services/training" },
        ],
      },
      {
        title: "Industries",
        main: [
          { name: "Healthcare", href: "/industries/healthcare" },
          { name: "Finance", href: "/industries/finance" },
          { name: "Retail", href: "/industries/retail" },
          { name: "Manufacturing", href: "/industries/manufacturing" },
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
          { name: "Blog", href: "/blog" },
          { name: "Case Studies", href: "/case-studies" },
          { name: "Whitepapers", href: "/whitepapers" },
        ],
      },
      {
        title: "Community",
        main: [
          { name: "Forum", href: "/forum" },
          { name: "Events", href: "/events" },
          { name: "Webinars", href: "/webinars" },
          { name: "Newsletter", href: "/newsletter" },
        ],
      },
    ],
  },
  {
    name: "Company",
    columns: [
      {
        title: "About Us",
        main: [
          { name: "Our Story", href: "/about" },
          { name: "Team", href: "/team" },
          { name: "Careers", href: "/careers" },
          { name: "Press", href: "/press" },
        ],
      },
      {
        title: "Contact",
        main: [
          { name: "Contact Us", href: "/contact" },
          { name: "Support", href: "/support" },
          { name: "Partners", href: "/partners" },
        ],
      },
    ],
  },
];