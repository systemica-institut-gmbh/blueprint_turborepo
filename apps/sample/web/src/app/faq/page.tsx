"use client";

import { FAQ } from '@repo/components';

export default function FAQPage() {
  return (
    <FAQ
      showCategoryFilter={true}
      items={[
          {
            question: "What is this design system?",
            answer: "This is a comprehensive design system built with React, TypeScript, and Tailwind CSS. It provides a collection of reusable components that follow best practices and accessibility standards. The system is organized in a monorepo structure using Turborepo for efficient development.",
            tags: ["Getting Started", "Overview"],
            category: "General"
          },
          {
            question: "How do I install and use these components?",
            answer: "The components are organized in a monorepo structure. You can import them from @repo/ui for base components or @repo/components for composed components. Simply add the package to your dependencies and import the components you need. For example: import { Button, Input } from '@repo/ui'",
            tags: ["Installation", "Setup", "Getting Started"],
            category: "Getting Started"
          },
          {
            question: "Are these components accessible?",
            answer: "Yes! All components are built with accessibility in mind, following WCAG 2.1 Level AA guidelines. They include proper ARIA attributes, keyboard navigation support, screen reader compatibility, and focus management. We test our components with various assistive technologies.",
            tags: ["Accessibility", "A11y", "WCAG"],
            category: "Accessibility"
          },
          {
            question: "Can I customize the styling?",
            answer: "Absolutely! The components use Tailwind CSS and support className props for easy customization. You can also override the design tokens in the design-system package to match your brand. All components are built with flexibility in mind and support both light and dark themes.",
            tags: ["Customization", "Styling", "Theming"],
            category: "Customization"
          },
          {
            question: "What technologies are used?",
            answer: "The design system is built with React 19, TypeScript, Tailwind CSS, and Next.js 15. We use Turborepo for monorepo management, Radix UI for accessible primitives, and follow modern best practices for performance and developer experience. The entire stack is optimized for type safety and developer productivity.",
            tags: ["Tech Stack", "Technologies"],
            category: "Technical"
          },
          {
            question: "Is there documentation available?",
            answer: "Yes! Each component is documented with TypeScript types, and you can see live examples in this demo app. The source code is well-commented and follows clear patterns. We also provide usage examples and best practices for each component.",
            tags: ["Documentation", "Docs", "Examples"],
            category: "General"
          },
          {
            question: "How do I contribute to the design system?",
            answer: "We welcome contributions! You can start by checking our GitHub repository, reading the contribution guidelines, and submitting pull requests. Make sure to follow our coding standards and include tests for new features. Join our community discussions to share ideas and feedback.",
            tags: ["Contributing", "Development", "Open Source"],
            category: "Development"
          },
          {
            question: "Does it support dark mode?",
            answer: "Yes! The design system fully supports dark mode out of the box. We use CSS variables and Tailwind's dark mode utilities to provide seamless theme switching. All components automatically adapt to the selected theme, and you can easily customize the color palette for both modes.",
            tags: ["Dark Mode", "Theming", "Colors"],
            category: "Customization"
          },
          {
            question: "What browsers are supported?",
            answer: "We support all modern browsers including Chrome, Firefox, Safari, and Edge (latest versions). The components work on both desktop and mobile devices. We follow progressive enhancement principles and ensure graceful degradation for older browsers.",
            tags: ["Browser Support", "Compatibility"],
            category: "Technical"
          },
          {
            question: "How do I report bugs or request features?",
            answer: "You can report bugs or request features through our GitHub Issues page. Please provide detailed information including reproduction steps, expected behavior, and your environment details. For feature requests, explain the use case and how it would benefit the community.",
            tags: ["Bug Reports", "Feature Requests", "Support"],
            category: "Support"
          },
          {
            question: "Is commercial use allowed?",
            answer: "Yes! This design system is open source and free to use in both personal and commercial projects. Check the license file for specific terms and conditions. We encourage you to use it in your products and share your feedback with the community.",
            tags: ["License", "Commercial Use", "Legal"],
            category: "General"
          },
          {
            question: "How do I handle form validation?",
            answer: "Our form components integrate seamlessly with popular form libraries like React Hook Form and Zod. We provide FormWrapper components and validation helpers to make form handling easier. Check out the Auth Components section in the demo for examples of form validation in action.",
            tags: ["Forms", "Validation", "React Hook Form"],
            category: "Development"
          },
          {
            question: "Can I use these components with other frameworks?",
            answer: "The components are built specifically for React and Next.js. However, the design tokens and styling principles can be adapted to other frameworks. The component patterns and accessibility guidelines can also serve as references for implementations in other ecosystems.",
            tags: ["Frameworks", "Compatibility", "React"],
            category: "Technical"
          },
          {
            question: "How do I optimize performance?",
            answer: "The design system is built with performance in mind. We use code splitting, lazy loading, and tree-shaking to minimize bundle size. Components are optimized for React 19's concurrent features. Follow our best practices guide for optimal performance in your applications.",
            tags: ["Performance", "Optimization", "Bundle Size"],
            category: "Technical"
          },
          {
            question: "What accessibility features are included?",
            answer: "Our components include keyboard navigation, focus management, ARIA labels and descriptions, screen reader announcements, high contrast mode support, and reduced motion preferences. We regularly audit components against WCAG guidelines and test with assistive technologies.",
            tags: ["Accessibility", "A11y", "Screen Readers"],
            category: "Accessibility"
          }
        ]}
    />
  );
}
