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
          { name: "Calendar & Scheduling", href: "/calendar" },
          { name: "Authentication Pages", href: "/auth/signin" },
          { name: "Dashboard Widgets", href: "/components/widgets" },
        ],
      },
      {
        title: "Form Elements",
        main: [
          { name: "Input Fields & Validation", href: "/components/inputs" },
          { name: "Buttons", href: "/components/buttons" },
          { name: "Checkboxes & Radio", href: "/components/checkboxes" },
          { name: "Select Dropdowns", href: "/components/select" },
        ],
      },
      {
        title: "Data Display",
        main: [
          { name: "Tables", href: "/components/tables" },
          { name: "Cards", href: "/components/cards" },
          { name: "Badges & Labels", href: "/components/badges" },
          { name: "Data Grids", href: "/components/grids" },
        ],
      },
      {
        title: "Navigation",
        main: [
          { name: "Menus", href: "/components/menus" },
          { name: "Breadcrumb Navigation", href: "/components/breadcrumbs" },
          { name: "Tabs", href: "/components/tabs" },
          { name: "Sidebar Navigation", href: "/components/sidebar" },
        ],
      },
      {
        title: "Feedback & Status",
        main: [
          { name: "Alert Messages", href: "/components/alerts" },
          { name: "Toast Notifications", href: "/components/notifications" },
          { name: "Progress Indicators", href: "/components/progress" },
          { name: "Loading States", href: "/components/loading" },
        ],
      },
      {
        title: "Layout",
        main: [
          { name: "Responsive Grid System", href: "/components/grid" },
          { name: "Containers", href: "/components/containers" },
          { name: "Dividers & Separators", href: "/components/dividers" },
        ],
      },
      {
        title: "Typography",
        main: [
          { name: "Headings", href: "/components/headings" },
          { name: "Text Styles & Formatting", href: "/components/text" },
          { name: "Code Blocks", href: "/components/code" },
        ],
      },
      {
        title: "Overlays & Modals",
        main: [
          { name: "Modal Dialogs", href: "/components/modals" },
          { name: "Confirmation Dialogs", href: "/components/dialogs" },
          { name: "Tooltips & Popovers", href: "/components/tooltips" },
          { name: "Dropdown Menus", href: "/components/dropdowns" },
        ],
      },
      {
        title: "Media",
        main: [
          { name: "Image Gallery", href: "/components/images" },
          { name: "Icon Library", href: "/components/icons" },
          { name: "User Avatars", href: "/components/avatars" },
        ],
      },
      {
        title: "Advanced Features",
        main: [
          { name: "Date & Time Pickers", href: "/components/datepicker" },
          { name: "File Upload & Management", href: "/components/upload" },
          { name: "Rich Text Editor", href: "/components/richtext" },
          { name: "Drag & Drop", href: "/components/dnd" },
        ],
      },
      {
        title: "Charts & Graphs",
        main: [
          { name: "Line Charts", href: "/components/charts/line" },
          { name: "Bar & Column Charts", href: "/components/charts/bar" },
          { name: "Pie & Donut Charts", href: "/components/charts/pie" },
        ],
      },
      {
        title: "Utilities",
        main: [
          { name: "Color Pickers", href: "/components/colorpicker" },
          { name: "Search & Autocomplete", href: "/components/search" },
          { name: "Pagination Controls", href: "/components/pagination" },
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
          { name: "Enterprise Solutions", href: "/products/category-1" },
          { name: "Professional Tools & Equipment", href: "/products/category-2" },
          { name: "Consumer Products", href: "/products/category-3" },
          { name: "Featured Collections", href: "/products/featured" },
          { name: "Limited Edition Series", href: "/products/special" },
        ],
        bottom: [
          { name: "Product Comparison Tool", href: "/products/compare" },
          { name: "Why Choose Our Products", href: "/products/why" },
        ],
      },
      {
        title: "Shop Products",
        main: [
          { name: "Shop All", href: "/shop" },
          { name: "Custom Configuration Builder", href: "/shop/customize" },
          { name: "Accessories & Add-ons", href: "/shop/accessories" },
          { name: "Extended Warranties", href: "/shop/add-ons" },
          { name: "Trade-In & Upgrade Program", href: "/trade-in" },
          { name: "Flexible Financing Options", href: "/financing" },
        ],
      },
      {
        title: "Product Support",
        main: [
          { name: "Product Help Center", href: "/support" },
          { name: "Premium Care Services", href: "/premium-care" },
          { name: "Software Updates & Downloads", href: "/updates" },
          { name: "Family Sharing Plans", href: "/family" },
          { name: "Compatible Applications", href: "/apps" },
          { name: "VIP Membership Benefits", href: "/membership" },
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
          { name: "Strategic Consulting", href: "/services/consulting" },
          { name: "Implementation & Migration", href: "/services/implementation" },
          { name: "Training & Certification", href: "/services/training" },
          { name: "24/7 Support Plans", href: "/services/support" },
          { name: "Managed Services", href: "/services/managed" },
        ],
      },
      {
        title: "Solutions",
        main: [
          { name: "Small Business Solutions", href: "/solutions/business" },
          { name: "Enterprise & Corporate", href: "/solutions/enterprise" },
          { name: "Educational Institutions", href: "/solutions/education" },
          { name: "Healthcare & Medical", href: "/solutions/healthcare" },
          { name: "Government & Public Sector", href: "/solutions/government" },
        ],
      },
      {
        title: "Industries",
        main: [
          { name: "Financial Services", href: "/industries/finance" },
          { name: "Retail & E-commerce", href: "/industries/retail" },
          { name: "Manufacturing", href: "/industries/manufacturing" },
          { name: "Technology", href: "/industries/tech" },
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
          { name: "Documentation & Guides", href: "/docs" },
          { name: "Video Tutorials", href: "/tutorials" },
          { name: "Blog & News", href: "/blog" },
          { name: "Case Studies & Success Stories", href: "/case-studies" },
          { name: "Webinars & Events", href: "/webinars" },
          { name: "Knowledge Base", href: "/kb" },
        ],
      },
      {
        title: "Community",
        main: [
          { name: "Community Forums", href: "/forums" },
          { name: "Events & Conferences", href: "/events" },
          { name: "Developer Portal & API", href: "/developers" },
          { name: "Partner Program", href: "/partners" },
          { name: "User Groups", href: "/usergroups" },
        ],
      },
      {
        title: "Support",
        main: [
          { name: "Help Center", href: "/help" },
          { name: "Contact Support", href: "/support/contact" },
          { name: "System Status", href: "/status" },
          { name: "Report an Issue", href: "/support/issues" },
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
