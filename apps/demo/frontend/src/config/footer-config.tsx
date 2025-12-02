import { Facebook, Twitter, Linkedin, Instagram, Github } from "lucide-react";
import type { FooterSection, SocialLink } from "@repo/components";

export const footerSections: FooterSection[] = [
  {
    title: "Product",
    links: [
      { name: "Features", href: "/features" },
      { name: "Pricing", href: "/pricing" },
      { name: "Security", href: "/security" },
      { name: "Roadmap", href: "/roadmap" },
    ],
  },
  {
    title: "Company",
    links: [
      { name: "About Us", href: "/about" },
      { name: "Careers", href: "/careers" },
      { name: "Blog", href: "/blog" },
      { name: "Press Kit", href: "/press" },
    ],
  },
  {
    title: "Resources",
    links: [
      { name: "Documentation", href: "/docs" },
      { name: "API Reference", href: "/api" },
      { name: "Support", href: "/support" },
      { name: "Community", href: "/community" },
    ],
  },
  {
    title: "Legal",
    links: [
      { name: "Privacy Policy", href: "/privacy" },
      { name: "Terms of Service", href: "/terms" },
      { name: "Cookie Policy", href: "/cookies" },
      { name: "Impressum", href: "/impressum" },
    ],
  },
];

export const socialLinks: SocialLink[] = [
  {
    name: "Facebook",
    href: "https://facebook.com",
    icon: <Facebook size={20} />,
  },
  {
    name: "Twitter",
    href: "https://twitter.com",
    icon: <Twitter size={20} />,
  },
  {
    name: "LinkedIn",
    href: "https://linkedin.com",
    icon: <Linkedin size={20} />,
  },
  {
    name: "Instagram",
    href: "https://instagram.com",
    icon: <Instagram size={20} />,
  },
  {
    name: "GitHub",
    href: "https://github.com",
    icon: <Github size={20} />,
  },
];

export const footerConfig = {
  logo: "logo/rotter-kollegen.svg",
  logoAlt: "Blueprint Logo",
  description:
    "Building modern web applications with cutting-edge technology. Empowering developers to create amazing digital experiences.",
  copyright: (
    <>
      &copy; {new Date().getFullYear()} Blueprint Application
      Hausverwaltungsgesellschaft mbH. All rights reserved.
    </>
  ),
  sections: footerSections,
  socialLinks: socialLinks,
  showNewsletter: true,
  newsletterHeading: "Stay Updated",
  newsletterDescription:
    "Subscribe to our newsletter for the latest updates, features, and news.",
  newsletterButtonText: "Subscribe",
  showBorder: true,
};
