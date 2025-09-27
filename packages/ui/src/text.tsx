import React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from './utils.js';

const textVariants = cva('font-primary', {
  variants: {
    size: {
      xs: 'text-xs',      // 12px
      sm: 'text-sm',      // 14px
      base: 'text-base',  // 16px
      lg: 'text-lg',      // 18px
      xl: 'text-xl',      // 20px
      '2xl': 'text-2xl',  // 24px
    },
    weight: {
      light: 'font-light',
      normal: 'font-normal',
      medium: 'font-medium',
      semibold: 'font-semibold',
      bold: 'font-bold',
      extrabold: 'font-extrabold',
      black: 'font-black',
    },
    textColor: {
      primary: 'text-text-primary',
      secondary: 'text-text-secondary',
      muted: 'text-text-muted',
      inverse: 'text-text-inverse',
      success: 'text-success',
      warning: 'text-warning',
      danger: 'text-danger',
      info: 'text-info',
    },
    leading: {
      none: 'leading-none',
      tight: 'leading-tight',
      snug: 'leading-snug',
      normal: 'leading-normal',
      relaxed: 'leading-relaxed',
      loose: 'leading-loose',
    },
    tracking: {
      tighter: 'tracking-tighter',
      tight: 'tracking-tight',
      normal: 'tracking-normal',
      wide: 'tracking-wide',
      wider: 'tracking-wider',
      widest: 'tracking-widest',
    },
    align: {
      left: 'text-left',
      center: 'text-center',
      right: 'text-right',
      justify: 'text-justify',
    },
  },
  defaultVariants: {
    size: 'base',
    weight: 'normal',
    textColor: 'primary',
    leading: 'normal',
    tracking: 'normal',
    align: 'left',
  },
});

// Define the variant props type separately
type TextVariantProps = VariantProps<typeof textVariants>;

export interface TextProps
  extends Omit<React.HTMLAttributes<HTMLElement>, 'color'> {
  size?: TextVariantProps['size'];
  weight?: TextVariantProps['weight'];
  textColor?: TextVariantProps['textColor'];
  leading?: TextVariantProps['leading'];
  tracking?: TextVariantProps['tracking'];
  align?: TextVariantProps['align'];
  as?: 'p' | 'span' | 'div' | 'label' | 'legend' | 'caption';
}

// Generic Text component that can work with any element
const Text = React.forwardRef<HTMLElement, TextProps>(
  ({ className, size, weight, textColor, leading, tracking, align, as: Component = 'p', ...props }, ref) => {
    return (
      <Component
        className={cn(textVariants({ size, weight, textColor, leading, tracking, align }), className)}
        ref={ref as any}
        {...props}
      />
    );
  }
);

Text.displayName = 'Text';

// Specific components with proper ref types
const Paragraph = React.forwardRef<HTMLParagraphElement, Omit<TextProps, 'as'>>(
  ({ className, size, weight, textColor, leading, tracking, align, ...props }, ref) => {
    return (
      <p
        className={cn(textVariants({ size, weight, textColor, leading, tracking, align }), className)}
        ref={ref}
        {...props}
      />
    );
  }
);

const Span = React.forwardRef<HTMLSpanElement, Omit<TextProps, 'as'>>(
  ({ className, size, weight, textColor, leading, tracking, align, ...props }, ref) => {
    return (
      <span
        className={cn(textVariants({ size, weight, textColor, leading, tracking, align }), className)}
        ref={ref}
        {...props}
      />
    );
  }
);

const Label = React.forwardRef<HTMLLabelElement, Omit<TextProps, 'as'>>(
  ({ className, size, weight, textColor, leading, tracking, align, ...props }, ref) => {
    return (
      <label
        className={cn(textVariants({ size, weight, textColor, leading, tracking, align }), className)}
        ref={ref}
        {...props}
      />
    );
  }
);

Paragraph.displayName = 'Paragraph';
Span.displayName = 'Span';
Label.displayName = 'Label';

export { Text, Paragraph, Span, Label, textVariants };
export type TextVariants = TextVariantProps;