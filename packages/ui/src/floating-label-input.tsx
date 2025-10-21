import * as React from "react";
import { cn } from "./utils";
import { Input } from "./input";
import { Label } from "./label";

const FloatingInput = React.forwardRef<
  HTMLInputElement,
  Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size'>
>(({ className, ...props }, ref) => {
  return (
    <Input
      placeholder=" "
      className={cn(
        "peer text-muted-strong dark:bg-background [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none",
        className
      )}
      ref={ref}
      {...props}
    />
  );
});
FloatingInput.displayName = "FloatingInput";

const FloatingLabel = React.forwardRef<
  React.ElementRef<typeof Label>,
  React.ComponentPropsWithoutRef<typeof Label>
>(({ className, ...props }, ref) => {
  return (
    <Label
      className={cn(
        "pointer-events-none peer-focus:secondary peer-focus:dark:secondary absolute start-2 top-2 z-10 origin-[0] -translate-y-4 scale-75 transform bg-background px-2 text-sm text-muted-foreground duration-300 peer-placeholder-shown:top-5 peer-placeholder-shown:-translate-y-1/2 peer-placeholder-shown:scale-100 peer-focus:top-2 peer-focus:-translate-y-4 peer-focus:scale-75 peer-focus:px-2 dark:bg-background rtl:peer-focus:left-auto rtl:peer-focus:translate-x-1/4 cursor-text",
        "peer-aria-[invalid=true]:text-destructive",
        className
      )}
      ref={ref}
      {...props}
    />
  );
});
FloatingLabel.displayName = "FloatingLabel";

export type FloatingLabelInputProps = Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size'> & {
  label?: string;
  icon?: React.ReactNode;
  labelClassName?: string;
};

const FloatingLabelInput = React.forwardRef<
  React.ElementRef<typeof FloatingInput>,
  React.PropsWithoutRef<FloatingLabelInputProps>
>(({ id, label, icon, className, labelClassName, ...props }, ref) => {
  return (
    <div className="relative">
      <FloatingInput
        ref={ref}
        id={id}
        {...props}
        className={cn(icon && "pr-6.5", className)}
      />
      {icon && (
        <div className="absolute right-2 top-3 flex items-center justify-center">
          <div className="size-4 text-muted-foreground flex items-center justify-center">
            {icon}
          </div>
        </div>
      )}
      {label && (
        <FloatingLabel htmlFor={id} className={labelClassName}>
          {label}
        </FloatingLabel>
      )}
    </div>
  );
});
FloatingLabelInput.displayName = "FloatingLabelInput";

export { FloatingInput, FloatingLabel, FloatingLabelInput };
