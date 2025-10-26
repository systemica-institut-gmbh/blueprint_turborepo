import type { MenuItem } from "@repo/components";

export const headerMenus: MenuItem[] = [
  {
    name: "Home",
    href: "/",
  },
  {
    name: "Components",
    columns: [
      {
        title: "UI Components",
        main: [
          { name: "Calendar", href: "/calendar" },
          { name: "Auth Pages", href: "/auth/signin" },
        ],
      },
      {
        title: "Form Elements",
        main: [
          { name: "Input Fields", href: "/components/inputs" },
          { name: "Buttons", href: "/components/buttons" },
          { name: "Checkboxes", href: "/components/checkboxes" },
        ],
      },
      {
        title: "Data Display",
        main: [
          { name: "Tables", href: "/components/tables" },
          { name: "Cards", href: "/components/cards" },
          { name: "Badges", href: "/components/badges" },
        ],
      },
      {
        title: "Navigation",
        main: [
          { name: "Menus", href: "/components/menus" },
          { name: "Breadcrumbs", href: "/components/breadcrumbs" },
          { name: "Tabs", href: "/components/tabs" },
        ],
      },
      {
        title: "Feedback",
        main: [
          { name: "Alerts", href: "/components/alerts" },
          { name: "Notifications", href: "/components/notifications" },
          { name: "Progress", href: "/components/progress" },
        ],
      },
      {
        title: "Layout",
        main: [
          { name: "Grid System", href: "/components/grid" },
          { name: "Containers", href: "/components/containers" },
          { name: "Dividers", href: "/components/dividers" },
        ],
      },
      {
        title: "Typography",
        main: [
          { name: "Headings", href: "/components/headings" },
          { name: "Text Styles", href: "/components/text" },
          { name: "Code Blocks", href: "/components/code" },
        ],
      },
      {
        title: "Overlays",
        main: [
          { name: "Modals", href: "/components/modals" },
          { name: "Dialogs", href: "/components/dialogs" },
          { name: "Tooltips", href: "/components/tooltips" },
        ],
      },
      {
        title: "Media",
        main: [
          { name: "Images", href: "/components/images" },
          { name: "Icons", href: "/components/icons" },
          { name: "Avatars", href: "/components/avatars" },
        ],
      },
      {
        title: "Advanced",
        main: [
          { name: "Date Pickers", href: "/components/datepicker" },
          { name: "File Upload", href: "/components/upload" },
          { name: "Rich Text", href: "/components/richtext" },
        ],
      },
    ],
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
