"use client";

import {
  useForm,
  type UseFormReturn,
  type DefaultValues,
  type SubmitHandler
} from "react-hook-form";
import { z, type ZodType } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Form } from "@repo/ui/form";
import { type RefObject, useEffect } from "react";

type FormSchema<T extends ZodType> = z.infer<T>;

export type ZodFormWrapperProps<T extends ZodType> = {
  schema: T;
  onSubmit: SubmitHandler<FormSchema<T>>;
  children: (form: UseFormReturn<FormSchema<T>>) => React.ReactNode;
  defaultValues?: DefaultValues<FormSchema<T>>;
  formRef?: RefObject<UseFormReturn<FormSchema<T>> | null>;
  disabled?: boolean;
};

export function ZodFormWrapper<T extends ZodType>({
  schema,
  onSubmit,
  children,
  defaultValues,
  formRef,
  disabled = false
}: ZodFormWrapperProps<T>) {
  const form = useForm<FormSchema<T>>({
    resolver: zodResolver(schema as any),
    defaultValues,
    mode: "onChange",
  });

  // Set the ref current safely
  useEffect(() => {
    if (formRef && "current" in formRef) {
      (formRef as { current: UseFormReturn<FormSchema<T>> | null }).current = form;
    }
  }, [form, formRef]);

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)}>
        <fieldset disabled={disabled}>{children(form)}</fieldset>
      </form>
    </Form>
  );
}
