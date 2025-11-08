"use client";

import React, { useState, useCallback } from "react";
import { cn } from "@repo/ui/utils";
import { Button } from "@repo/ui/button";
import {
    Upload,
    X,
    FileIcon,
    User,
    Phone,
    Mail,
    AlignLeft
} from "lucide-react";
import { ZodFormWrapper } from "../form";
import { z } from "zod";
import type { UseFormReturn } from "react-hook-form";

export interface ContactProps {
    title?: string;
    description?: string;
    privacyNotice?: string;
    onSubmit?: (data: ContactFormData) => void | Promise<void>;
    className?: string;
}

export interface ContactFormData {
    name: string;
    email: string;
    phone: string;
    subject: string;
    message: string;
    attachment?: File;
}

const contactSchema = z.object({
    name: z.string().min(1, "Name is required"),
    email: z.string().email("Please enter a valid email address"),
    phone: z.string().min(1, "Phone number is required"),
    subject: z.string().min(1, "Subject is required"),
    message: z.string().min(1, "Message is required"),
});

type ContactFormValues = z.infer<typeof contactSchema>;

export default function Contact({
    title = "Message us",
    description = "Fill in the information required in the form and we will get back to you within one hour.",
    privacyNotice = "Your information will be kept private and confidential and will be used by Hyer® only. Fields marked * must be completed before submitting. All details provided by you will be held by Hyer® and used in accordance with our Privacy Policy.",
    onSubmit,
    className,
}: ContactProps) {
    const [attachment, setAttachment] = useState<File | null>(null);
    const [isDragging, setIsDragging] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        setIsDragging(false);
        const files = e.dataTransfer.files;
        if (files && files[0]) {
            if (files[0].size > 10 * 1024 * 1024) {
                alert("File size must be less than 10MB");
                return;
            }
            setAttachment(files[0]);
        }
    }, []);

    const handleDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        setIsDragging(true);
    }, []);

    const handleDragLeave = useCallback((e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        setIsDragging(false);
    }, []);

    const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
        const files = e.target.files;
        if (files && files[0]) {
            if (files[0].size > 10 * 1024 * 1024) {
                alert("File size must be less than 10MB");
                return;
            }
            setAttachment(files[0]);
        }
    }, []);

    const removeAttachment = useCallback(() => {
        setAttachment(null);
    }, []);

    const handleFormSubmit = async (data: ContactFormValues) => {
        setIsSubmitting(true);
        try {
            const formData: ContactFormData = {
                ...data,
                attachment: attachment || undefined,
            };
            await onSubmit?.(formData);
            setAttachment(null);
        } catch (error) {
            console.error("Form submission error:", error);
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className={cn("w-full", className)}>
            <style dangerouslySetInnerHTML={{
                __html: `
                    .contact-input::placeholder,
                    .contact-textarea::placeholder {
                        color: hsl(var(--muted-foreground)) !important;
                        font-size: 1.5rem !important;
                        line-height: 2rem !important;
                        font-weight: 700 !important;
                        font-style: normal !important;
                        opacity: 0.3 !important;
                    }
                `
            }} />

            {/* Message Form Section */}
            <section className="bg-white py-16 lg:py-24">
                <div className="mx-auto max-w-7xl px-6 lg:px-8">
                    <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-16">
                        {/* Message Title - Left */}
                        <div className="lg:col-span-4">
                            <h2 className="text-4xl font-medium tracking-tight lg:text-7xl">
                                {title}
                            </h2>
                        </div>

                        {/* Form - Right */}
                        <div className="lg:col-span-8">
                            <div className="mb-8">
                                <p className="mb-6 text-lg leading-5 text-gray-700 lg:text-xl">
                                    {description}
                                </p>

                                {/* Privacy Notice */}
                                <p className="text-lg leading-5 text-gray-600 lg:text-xl">
                                    {privacyNotice}
                                </p>
                            </div>

                            {/* Form */}
                            <ZodFormWrapper
                                schema={contactSchema}
                                onSubmit={handleFormSubmit}
                                disabled={isSubmitting}
                            >
                                {(form: UseFormReturn<ContactFormValues>) => (
                                    <div className="space-y-12">
                                        {/* Name */}
                                        <div>
                                            <label
                                                htmlFor="name"
                                                className="mb-2 block text-lg font-bold text-gray-400"
                                            >
                                                Name*
                                            </label>
                                            <div className="relative">
                                                <input
                                                    id="name"
                                                    type="text"
                                                    placeholder="Name"
                                                    {...form.register("name")}
                                                    className={cn(
                                                        "contact-input w-full border-0 border-b-2 bg-transparent pb-3 pr-10 text-lg font-bold leading-5 text-foreground transition-colors focus:border-black focus:outline-none lg:text-2xl",
                                                        form.formState.errors.name ? "border-red-500" : "border-gray-200"
                                                    )}
                                                />
                                                <User className="absolute right-0 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
                                            </div>
                                            {form.formState.errors.name && (
                                                <p className="mt-1 text-lg leading-5 text-red-500 lg:text-xl">
                                                    {form.formState.errors.name.message}
                                                </p>
                                            )}
                                        </div>

                                        {/* Email */}
                                        <div>
                                            <label
                                                htmlFor="email"
                                                className="mb-2 block text-lg font-bold text-gray-400"
                                            >
                                                Email*
                                            </label>
                                            <div className="relative">
                                                <input
                                                    id="email"
                                                    type="email"
                                                    placeholder="Email address"
                                                    {...form.register("email")}
                                                    className={cn(
                                                        "contact-input w-full border-0 border-b-2 bg-transparent pb-3 pr-10 text-lg font-bold leading-5 text-foreground transition-colors focus:border-black focus:outline-none lg:text-2xl",
                                                        form.formState.errors.email ? "border-red-500" : "border-gray-200"
                                                    )}
                                                />
                                                <Mail className="absolute right-0 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
                                            </div>
                                            {form.formState.errors.email && (
                                                <p className="mt-1 text-lg leading-5 text-red-500 lg:text-xl">
                                                    {form.formState.errors.email.message}
                                                </p>
                                            )}
                                        </div>

                                        {/* Phone */}
                                        <div>
                                            <label
                                                htmlFor="phone"
                                                className="mb-2 block text-lg font-bold text-gray-400"
                                            >
                                                Phone number*
                                            </label>
                                            <div className="relative">
                                                <input
                                                    id="phone"
                                                    type="tel"
                                                    placeholder="+31"
                                                    {...form.register("phone")}
                                                    className={cn(
                                                        "contact-input w-full border-0 border-b-2 bg-transparent pb-3 pr-10 text-lg font-bold leading-5 text-foreground transition-colors focus:border-black focus:outline-none lg:text-2xl",
                                                        form.formState.errors.phone ? "border-red-500" : "border-gray-200"
                                                    )}
                                                />
                                                <Phone className="absolute right-0 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
                                            </div>
                                            {form.formState.errors.phone && (
                                                <p className="mt-1 text-lg leading-5 text-red-500 lg:text-xl">
                                                    {form.formState.errors.phone.message}
                                                </p>
                                            )}
                                        </div>

                                        {/* Subject */}
                                        <div>
                                            <label
                                                htmlFor="subject"
                                                className="mb-2 block text-lg font-bold text-gray-400"
                                            >
                                                Subject
                                            </label>
                                            <div className="relative">
                                                <input
                                                    id="subject"
                                                    type="text"
                                                    placeholder="Subject"
                                                    {...form.register("subject")}
                                                    className={cn(
                                                        "contact-input w-full border-0 border-b-2 bg-transparent pb-3 pr-10 text-lg font-bold leading-5 text-foreground transition-colors focus:border-black focus:outline-none lg:text-2xl",
                                                        form.formState.errors.subject ? "border-red-500" : "border-gray-200"
                                                    )}
                                                />
                                                <AlignLeft className="absolute right-0 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
                                            </div>
                                            {form.formState.errors.subject && (
                                                <p className="mt-1 text-lg leading-5 text-red-500 lg:text-xl">
                                                    {form.formState.errors.subject.message}
                                                </p>
                                            )}
                                        </div>

                                        {/* Message */}
                                        <div>
                                            <label
                                                htmlFor="message"
                                                className="mb-2 block text-lg font-bold text-gray-400"
                                            >
                                                Message
                                            </label>
                                            <div className="relative">
                                                <textarea
                                                    id="message"
                                                    rows={10}
                                                    placeholder="Type here..."
                                                    {...form.register("message")}
                                                    className={cn(
                                                        "w-full resize-none border-0 border-b-2 bg-transparent pb-3 pr-10 text-lg font-bold leading-5 text-foreground transition-colors focus:border-black focus:outline-none lg:text-2xl",
                                                        form.formState.errors.message ? "border-red-500" : "border-gray-200"
                                                    )}
                                                />
                                            </div>
                                            {form.formState.errors.message && (
                                                <p className="mt-1 text-lg leading-5 text-red-500 lg:text-xl">
                                                    {form.formState.errors.message.message}
                                                </p>
                                            )}
                                        </div>

                                        {/* File Attachment (Optional) */}
                                        <div>
                                            <label
                                                className="mb-2 block text-lg font-bold text-gray-400"
                                            >
                                                Attachment (Optional)
                                            </label>

                                            {!attachment ? (
                                                <div
                                                    onDrop={handleDrop}
                                                    onDragOver={handleDragOver}
                                                    onDragLeave={handleDragLeave}
                                                    className={cn(
                                                        "relative rounded-br-[2rem] border-2 border-dashed transition-colors",
                                                        isDragging
                                                            ? "border-black bg-gray-50"
                                                            : "border-gray-200 hover:border-gray-300"
                                                    )}
                                                >
                                                    <input
                                                        type="file"
                                                        id="file-upload"
                                                        className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                                                        onChange={handleFileSelect}
                                                        accept=".pdf,.doc,.docx,.txt,.png,.jpg,.jpeg"
                                                    />
                                                    <div className="flex flex-col items-center justify-center px-4 py-8 text-center">
                                                        <Upload className="mb-3 h-10 w-10 text-gray-400" />
                                                        <p className="text-lg leading-5 text-gray-600 lg:text-xl">
                                                            Drop your file here, or{" "}
                                                            <span className="font-medium text-black">browse</span>
                                                        </p>
                                                        <p className="mt-1 text-lg leading-5 text-gray-500 lg:text-xl">
                                                            PDF, DOC, DOCX, TXT, PNG, JPG (max 10MB)
                                                        </p>
                                                    </div>
                                                </div>
                                            ) : (
                                                <div className="flex items-center justify-between rounded-br-[2rem] border border-gray-200 bg-gray-50 p-4">
                                                    <div className="flex items-center gap-3">
                                                        <div className="rounded bg-black/10 p-2">
                                                            <FileIcon className="h-5 w-5 text-gray-700" />
                                                        </div>
                                                        <div>
                                                            <p className="text-lg font-medium leading-5 text-gray-900 lg:text-xl">
                                                                {attachment.name}
                                                            </p>
                                                            <p className="text-lg leading-5 text-gray-500 lg:text-xl">
                                                                {(attachment.size / 1024).toFixed(2)} KB
                                                            </p>
                                                        </div>
                                                    </div>
                                                    <button
                                                        type="button"
                                                        onClick={removeAttachment}
                                                        className="rounded-full p-1 transition-colors hover:bg-gray-200"
                                                    >
                                                        <X className="h-5 w-5 text-gray-600" />
                                                    </button>
                                                </div>
                                            )}
                                        </div>

                                        {/* Submit Button */}
                                        <div>
                                            <Button
                                                type="submit"
                                                disabled={isSubmitting}
                                                size="lg"
                                                className="text-lg leading-5 lg:text-xl"
                                            >
                                                {isSubmitting ? "Sending..." : "Send message"}
                                            </Button>
                                        </div>
                                    </div>
                                )}
                            </ZodFormWrapper>
                        </div>
                    </div>
                </div>
            </section>
        </div>
    );
}
