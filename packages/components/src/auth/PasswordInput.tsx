"use client";

import { useState } from "react";
import { EyeIcon, EyeOffIcon } from "lucide-react";
import { FloatingLabelInput } from "@repo/ui/floating-label-input";
import {
  FormField,
  FormItem,
  FormControl,
  FormMessage,
} from "@repo/ui/form";
import type { UseFormReturn, FieldValues, Path } from "react-hook-form";

export const passwordRules = [
  { text: "At least 8 characters", regex: /.{8,}/ },
  { text: "At least one uppercase letter (A-Z)", regex: /[A-Z]/ },
  { text: "At least one number (0-9)", regex: /[0-9]/ },
  { text: "At least one special character (@$!%*?&)", regex: /[@$!%*?&]/ },
];

export interface PasswordInputProps<T extends FieldValues> {
  form: UseFormReturn<T>;
  name: Path<T>;
  label: string;
  id: string;
}

export function PasswordInput<T extends FieldValues>({
  form,
  name,
  label,
  id
}: PasswordInputProps<T>) {
  const [showPassword, setShowPassword] = useState(false);

  return (
    <FormField
      control={form.control}
      name={name}
      render={({ field }) => (
        <FormItem>
          <FormControl>
            <div className="relative">
              <FloatingLabelInput
                {...field}
                id={id}
                label={label}
                type={showPassword ? "text" : "password"}
                aria-invalid={!!form.formState.errors[name]}
              />
              <span
                className="absolute cursor-pointer right-3 top-1/2 transform -translate-y-1/2"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? (
                  <EyeOffIcon
                    className={`size-4 ${form.formState.errors[name] ? "text-destructive" : "text-muted-foreground"}`}
                  />
                ) : (
                  <EyeIcon
                    className={`size-4 ${form.formState.errors[name] ? "text-destructive" : "text-muted-foreground"}`}
                  />
                )}
              </span>
            </div>
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
  );
}
