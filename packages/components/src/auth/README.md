# Auth Components

A comprehensive authentication system built with Next.js, Tailwind CSS, and the Blueprint Design System. All components are fully responsive, centered on screen, and optimized for both desktop and mobile views.

## Features

- ✅ **Sign In** - Email/password authentication with Google OAuth option
- ✅ **Sign Up** - Multi-field registration form with validation
- ✅ **Google Sign Up Flow** - Multi-step wizard with progress tracking
- ✅ **Progress Bar** - Visual step indicator with percentage complete
- ✅ **Mobile Responsive** - Optimized layouts for all screen sizes
- ✅ **Centered Design** - Components centered on screen with proper spacing
- ✅ **Design System Integration** - Uses `@repo/ui` components and design tokens
- ✅ **Form Validation** - Comprehensive client-side validation
- ✅ **TypeScript Support** - Fully typed with exported interfaces

## Components

### 1. SignIn
A sign-in form with email/password authentication and Google OAuth option.

**Props:**
- `onSubmit?: (email: string, password: string) => void` - Callback for email/password sign-in
- `onGoogleSignIn?: () => void` - Callback for Google OAuth
- `onBackToHome?: () => void` - Callback for home navigation

**Features:**
- Email and password input with validation
- "Sign in with Google" button with Google icon
- Forgot password link
- Link to sign-up page
- Back to home button
- Centered layout with mobile responsiveness

**Example:**
```tsx
import { SignIn } from "@repo/components";

export default function SignInPage() {
  return (
    <SignIn
      onSubmit={(email, password) => {
        console.log("Sign in:", { email, password });
      }}
      onGoogleSignIn={() => {
        console.log("Google sign-in");
      }}
      onBackToHome={() => {
        router.push("/");
      }}
    />
  );
}
```

### 2. SignUp
A sign-up form with comprehensive field collection and validation.

**Props:**
- `onSubmit?: (data: SignUpFormData) => void` - Callback with form data
- `onGoogleSignUp?: () => void` - Callback for Google OAuth sign-up
- `onBackToHome?: () => void` - Callback for home navigation

**Form Fields:**
- First Name and Last Name (side-by-side on desktop, stacked on mobile)
- Email
- Mobile Number
- Password
- Confirm Password

**Validation:**
- All fields required
- Email format validation
- Mobile number format (10+ digits)
- Password minimum 8 characters
- Password confirmation match

**Example:**
```tsx
import { SignUp } from "@repo/components";

export default function SignUpPage() {
  return (
    <SignUp
      onSubmit={(data) => {
        console.log("Sign up:", data);
      }}
      onGoogleSignUp={() => {
        router.push("/auth/google-signup");
      }}
      onBackToHome={() => {
        router.push("/");
      }}
    />
  );
}
```

### 3. GoogleSignUpFlow
A multi-step flow for Google OAuth sign-up with progress tracking.

**Props:**
- `userEmail?: string` - Email from Google OAuth
- `onComplete?: (data: GoogleSignUpData) => void` - Callback when complete
- `onResendOTP?: () => void` - Callback to resend OTP
- `onBackToHome?: () => void` - Callback for home navigation

**Steps:**

**Step 1: Personal Information (25% complete)**
- First Name input
- Date of Birth input (must be 13+ years old)
- Continue button

**Step 2: Email Verification (50% complete)**
- OTP input (6 digits)
- Resend OTP button
- Back and Verify buttons

**Step 3: Password Setup (75% complete)**
- Password input with requirements:
  - Minimum 8 characters
  - At least one uppercase letter
  - At least one lowercase letter
  - At least one number
- Confirm Password input
- Back and Complete Setup buttons

**Step 4: Success (100% complete)**
- Success icon and message
- Go to Home button

**Progress Tracking:**
- Linear progress bar showing % complete
- Step counter (e.g., "Step 2 of 3")
- Visual step indicators with checkmarks for completed steps
- Responsive step labels (hidden on mobile)

**Example:**
```tsx
import { GoogleSignUpFlow } from "@repo/components";

export default function GoogleSignUpPage() {
  return (
    <GoogleSignUpFlow
      userEmail="user@example.com"
      onComplete={(data) => {
        console.log("Google sign-up complete:", data);
      }}
      onResendOTP={() => {
        console.log("Resend OTP");
      }}
      onBackToHome={() => {
        router.push("/");
      }}
    />
  );
}
```

## Design System Integration

All components use the Blueprint Design System:

**UI Components:**
- `Button` from `@repo/ui/button`
- `Input` from `@repo/ui/input`
- `Heading` from `@repo/ui/heading`
- `Text` from `@repo/ui/text`
- `Progress` from `@repo/ui/progress`
- `cn` utility from `@repo/ui/utils`

**Styling:**
- Tailwind CSS classes
- Design system color tokens (primary, neutral, danger, success, etc.)
- Responsive breakpoints (sm, md, lg)
- Consistent spacing and shadows

## Mobile Responsiveness

All components are fully responsive:

**Layout:**
- Centered on screen with `min-h-screen flex items-center justify-center`
- Maximum width of `max-w-md` for optimal mobile viewing
- Responsive padding: `px-4 py-8 sm:py-12`
- Card-based design with white background and shadow

**Form Elements:**
- Grid layout for first/last name: `grid-cols-1 sm:grid-cols-2`
- Full-width inputs on mobile
- Touch-friendly button sizes (size="lg")
- Proper spacing between elements

**Progress Indicator:**
- Responsive step circles: `w-8 h-8 sm:w-10 sm:h-10`
- Responsive connector lines: `w-12 sm:w-16 md:w-20`
- Step labels hidden on mobile: `hidden sm:block`

## File Structure

```
src/auth/
├── SignIn.tsx              # Sign in component
├── SignUp.tsx              # Sign up component
├── GoogleSignUpFlow.tsx    # Multi-step Google sign-up
├── types.ts                # TypeScript interfaces
├── index.ts                # Exports
└── README.md               # This file
```

## TypeScript Types

```typescript
// Sign In
interface SignInProps {
  onSubmit?: (email: string, password: string) => void;
  onGoogleSignIn?: () => void;
  onBackToHome?: () => void;
}

// Sign Up
interface SignUpFormData {
  firstName: string;
  lastName: string;
  email: string;
  mobile: string;
  password: string;
  confirmPassword: string;
}

interface SignUpProps {
  onSubmit?: (data: SignUpFormData) => void;
  onGoogleSignUp?: () => void;
  onBackToHome?: () => void;
}

// Google Sign Up Flow
interface GoogleSignUpData {
  firstName: string;
  dateOfBirth: string;
  password: string;
  otp: string;
}

interface GoogleSignUpFlowProps {
  userEmail?: string;
  onComplete?: (data: GoogleSignUpData) => void;
  onBackToHome?: () => void;
  onResendOTP?: () => void;
}

type GoogleSignUpStep = 'personal-info' | 'otp-verification' | 'password-setup' | 'complete';
```

## Usage in Next.js App

Create these routes in your Next.js app:

```
app/
├── auth/
│   ├── signin/
│   │   └── page.tsx          # Use SignIn component
│   ├── signup/
│   │   └── page.tsx          # Use SignUp component
│   └── google-signup/
│       └── page.tsx          # Use GoogleSignUpFlow component
```

## Customization

You can customize the components by:

1. **Modifying design tokens** in `@repo/design-system`
2. **Adjusting button variants** using the `variant` prop
3. **Changing input sizes** using the `size` prop
4. **Adding custom validation** by extending the validation functions
5. **Styling with Tailwind** using the `className` prop

## Notes

- All components include "Back to home" functionality (optional)
- Forms include comprehensive client-side validation
- Error messages display below each input field
- Progress bar smoothly transitions between steps
- Components work seamlessly on mobile and desktop
- All callbacks are optional for flexibility
