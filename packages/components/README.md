# @repo/components

Blueprint components package for reusable UI components across multiple apps in the turborepo.

## Structure

This package contains **responsive components** that work across all screen sizes:

- **Header**: Apple-style header with dual navigation (primary/scrolled states) and responsive mobile menu
- **Footer**: Site footer component
- **Cookie**: Cookie banner component

## Header Component

Apple-style header with:
- Dual navigation states (primary and scrolled)
- Responsive design (desktop/mobile)
- Sheet-based mobile menu with accordion
- Navigation menu with dropdown support

### Usage

```tsx
import { Header } from "@repo/components";

export default function App() {
  return (
    <Header
      logo={<YourLogoComponent />}
      logo2={<YourScrolledLogoComponent />}
      logo3={<YourMobileLogoComponent />}
      menu={[
        {
          title: "Products",
          url: "#",
          items: [
            {
              title: "Product 1",
              url: "/products/1",
              description: "Description of product 1",
              icon: <Icon />
            }
          ]
        },
        {
          title: "About",
          url: "/about"
        }
      ]}
      auth={{
        login: {
          title: "Login",
          url: "/auth/login"
        },
        signup: {
          title: "Sign Up",
          url: "/auth/signup"
        }
      }}
    />
  );
}
```

### Props

```typescript
interface HeaderProps {
  /** Logo element for primary nav (not scrolled) */
  logo?: ReactNode;

  /** Logo element for secondary nav (scrolled) */
  logo2?: ReactNode;

  /** Logo element for mobile nav */
  logo3?: ReactNode;

  /** Menu items configuration */
  menu?: MenuItem[];

  /** Authentication buttons configuration */
  auth?: {
    login: { title: string; url: string };
    signup: { title: string; url: string };
  };

  /** Custom className */
  className?: string;
}

interface MenuItem {
  title: string;
  url: string;
  description?: string;
  icon?: ReactNode;
  items?: MenuItem[];  // For dropdown menus
}
```

## Design Philosophy

Components in this package are:
1. **Responsive**: Single component adapts to all screen sizes
2. **Composable**: Built using primitives from `@repo/ui`
3. **Styled**: Using `@repo/design-system` tokens and Tailwind CSS
4. **Type-safe**: Full TypeScript support

## Dependencies

- `@repo/ui`: Shadcn UI primitives (Button, Sheet, NavigationMenu, etc.)
- `@repo/design-system`: Design tokens and theme
- `next`: Next.js for Link and routing
- `lucide-react`: Icons
