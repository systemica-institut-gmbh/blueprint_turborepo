"use client";

import type { UseFormReturn, FieldValues, Path } from "react-hook-form";

export const passwordRules = [
  { text: "At least 8 characters", regex: /.{8,}/ },
  { text: "At least one uppercase letter (A-Z)", regex: /[A-Z]/ },
  { text: "At least one number (0-9)", regex: /[0-9]/ },
  { text: "At least one special character (@$!%*?&)", regex: /[@$!%*?&]/ },
];

export interface PasswordValidationProps<T extends FieldValues> {
  form: UseFormReturn<T>;
  name: Path<T>;
}

export function PasswordValidation<T extends FieldValues>({
  form,
  name
}: PasswordValidationProps<T>) {
  const password = form.watch(name) as string;
  const confirmPassword = form.watch('confirmPassword' as Path<T>) as string;

  const validations = [
    ...passwordRules.map(rule => ({
      text: rule.text,
      check: password ? rule.regex.test(password) : null,
    })),
    {
      text: "Passwords must match",
      check: confirmPassword
        ? password === confirmPassword
        : null,
    }
  ];

  return (
    <ul className="list-none list-inside flex flex-col gap-1">
      <li className="list-none text-sm font-medium">
        Password must include:
      </li>
      {validations.map((rule, index) => (
        <li
          key={index}
          className={`relative pl-4 text-sm ${rule.check === null
            ? 'text-foreground'
            : rule.check
              ? 'text-green-600'
              : 'text-destructive'
            }`}
        >
          <span className={`absolute left-0 top-2 w-1.5 h-1.5 rounded-full ${rule.check === null
            ? 'bg-foreground'
            : rule.check
              ? 'bg-green-600'
              : 'bg-destructive'
            }`}
          />
          {rule.text}
        </li>
      ))}
    </ul>
  );
}
