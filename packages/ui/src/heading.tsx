import React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from './utils.js';

// Enhanced heading variants that map to your design system tokens
const headingVariants = cva(
  'font-primary leading-tight tracking-tight',
  {
    variants: {
      level: {
        h1: 'text-4xl md:text-5xl lg:text-6xl', // 36px -> 48px -> 60px
        h2: 'text-3xl md:text-4xl lg:text-5xl', // 30px -> 36px -> 48px
        h3: 'text-2xl md:text-3xl lg:text-4xl', // 24px -> 30px -> 36px
        h4: 'text-xl md:text-2xl lg:text-3xl',  // 20px -> 24px -> 30px
        h5: 'text-lg md:text-xl lg:text-2xl',   // 18px -> 20px -> 24px
        h6: 'text-base md:text-lg lg:text-xl',  // 16px -> 18px -> 20px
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
      align: {
        left: 'text-left',
        center: 'text-center',
        right: 'text-right',
        justify: 'text-justify',
      },
    },
    defaultVariants: {
      level: 'h2',
      weight: 'bold',
      textColor: 'primary',
      align: 'left',
    },
  }
);

// Define the variant props type separately
type HeadingVariantProps = VariantProps<typeof headingVariants>;

// Create interface that excludes HTML color attribute completely
export interface HeadingProps
  extends Omit<React.HTMLAttributes<HTMLHeadingElement>, 'color'> {
  level?: HeadingVariantProps['level'];
  weight?: HeadingVariantProps['weight'];
  textColor?: HeadingVariantProps['textColor'];
  align?: HeadingVariantProps['align'];
  as?: 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6';
}

const Heading = React.forwardRef<HTMLHeadingElement, HeadingProps>(
  ({ className, level, weight, textColor, align, as, ...props }, ref) => {
    // Use the 'as' prop if provided, otherwise use the level
    const Component = as || level || 'h2';
    
    return (
      <Component
        className={cn(headingVariants({ level, weight, textColor, align }), className)}
        ref={ref}
        {...props}
      />
    );
  }
);

Heading.displayName = 'Heading';

// Specific heading components for convenience
const H1 = React.forwardRef<HTMLHeadingElement, Omit<HeadingProps, 'level' | 'as'>>(
  (props, ref) => <Heading {...props} level="h1" as="h1" ref={ref} />
);

const H2 = React.forwardRef<HTMLHeadingElement, Omit<HeadingProps, 'level' | 'as'>>(
  (props, ref) => <Heading {...props} level="h2" as="h2" ref={ref} />
);

const H3 = React.forwardRef<HTMLHeadingElement, Omit<HeadingProps, 'level' | 'as'>>(
  (props, ref) => <Heading {...props} level="h3" as="h3" ref={ref} />
);

const H4 = React.forwardRef<HTMLHeadingElement, Omit<HeadingProps, 'level' | 'as'>>(
  (props, ref) => <Heading {...props} level="h4" as="h4" ref={ref} />
);

const H5 = React.forwardRef<HTMLHeadingElement, Omit<HeadingProps, 'level' | 'as'>>(
  (props, ref) => <Heading {...props} level="h5" as="h5" ref={ref} />
);

const H6 = React.forwardRef<HTMLHeadingElement, Omit<HeadingProps, 'level' | 'as'>>(
  (props, ref) => <Heading {...props} level="h6" as="h6" ref={ref} />
);

H1.displayName = 'H1';
H2.displayName = 'H2';
H3.displayName = 'H3';
H4.displayName = 'H4';
H5.displayName = 'H5';
H6.displayName = 'H6';

export { Heading, H1, H2, H3, H4, H5, H6, headingVariants };
export type HeadingVariants = HeadingVariantProps;