"use client";

import React from "react";
import { cn } from "@repo/ui/utils";
import { Mail, MapPin, Info } from "lucide-react";

export interface IconFeatureProps {
    title?: string;
    emailLabel?: string;
    email?: string;
    locationLabel?: string;
    locationTitle?: string;
    locationSubtitle?: string;
    locationAddress?: string;
    infoLabel?: string;
    chamberOfCommerce?: string;
    vat?: string;
    officeImage?: string;
    officeImageAlt?: string;
    className?: string;
}

export default function IconFeature({
    title = "Contact us",
    emailLabel = "E-mail us",
    email = "hyer@flyhyer.com",
    locationLabel = "Find us",
    locationTitle = "Eindhoven (HQ)",
    locationSubtitle = "Succeed Offices",
    locationAddress = "Stadhuisplein 10 — 5611 EM — Eindhoven\nThe Netherlands",
    infoLabel = "Info",
    chamberOfCommerce = "Dutch Chamber of Commerce: 80195520",
    vat = "VAT: NL861584594B01",
    officeImage,
    officeImageAlt = "Office space",
    className,
}: IconFeatureProps) {
    return (
        <div className={cn("w-full", className)}>
            {/* Contact Information Section */}
            <section className="bg-white py-16 lg:py-24">
                <div className="mx-auto max-w-7xl px-6 lg:px-8">
                    <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-16">
                        {/* Contact Title - Left */}
                        <div className="lg:col-span-4">
                            <h2 className="text-4xl font-medium tracking-tight lg:text-7xl">
                                {title}
                            </h2>
                        </div>

                        {/* Contact Details - Right */}
                        <div className="lg:col-span-8">
                            <div className="grid grid-cols-1 gap-12 sm:grid-cols-2">
                                {/* E-mail */}
                                <div>
                                    <div className="mb-6 inline-flex h-24 w-24 items-center justify-center rounded-br-[2rem] border-2 border-dashed border-gray-300 p-4">
                                        <Mail className="h-10 w-10 text-gray-700" />
                                    </div>
                                    <h3 className="mb-6 text-lg font-bold leading-5 text-foreground lg:text-2xl">
                                        {emailLabel}
                                    </h3>
                                    <p className="text-lg font-normal leading-5 text-foreground lg:text-xl">
                                        Please an e-mail to{" "}
                                        <a href={`mailto:${email}`} className="hover:underline">
                                            {email}
                                        </a>
                                    </p>
                                </div>

                                {/* Find us */}
                                <div>
                                    <div className="mb-6 inline-flex h-24 w-24 items-center justify-center rounded-br-[2rem] border-2 border-dashed border-gray-300 p-4">
                                        <MapPin className="h-10 w-10 text-gray-700" />
                                    </div>
                                    <h3 className="mb-6 text-lg font-bold leading-5 text-foreground lg:text-2xl">
                                        {locationLabel}
                                    </h3>
                                    <div className="text-lg font-normal leading-5 text-foreground lg:text-xl">
                                        <p className="font-semibold">{locationTitle}</p>
                                        <p>{locationSubtitle}</p>
                                        <p className="whitespace-pre-line">{locationAddress}</p>
                                    </div>
                                </div>

                                {/* Info */}
                                <div className="sm:col-span-2">
                                    <div className="mb-6 inline-flex h-24 w-24 items-center justify-center rounded-br-[2rem] border-2 border-dashed border-gray-300 p-4">
                                        <Info className="h-10 w-10 text-gray-700" />
                                    </div>
                                    <h3 className="mb-6 text-lg font-bold leading-5 text-foreground lg:text-2xl">
                                        {infoLabel}
                                    </h3>
                                    <div className="text-lg font-normal leading-5 text-foreground lg:text-xl">
                                        <p>{chamberOfCommerce}</p>
                                        <p>{vat}</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Office Image - Spans columns 2-3 only */}
            {officeImage && (
                <section className="bg-white pb-16 lg:pb-24">
                    <div className="mx-auto max-w-7xl px-6 lg:px-8">
                        <div className="grid grid-cols-1 lg:grid-cols-12 lg:gap-16">
                            {/* Empty space for column 1 */}
                            <div className="hidden lg:block lg:col-span-4"></div>

                            {/* Image in columns 2-3 */}
                            <div className="lg:col-span-8">
                                <img
                                    src={officeImage}
                                    alt={officeImageAlt}
                                    className="h-auto w-full rounded-br-[3rem] object-cover"
                                />
                            </div>
                        </div>
                    </div>
                </section>
            )}

            {/* Horizontal Line */}
            <div className="mx-auto max-w-7xl px-6 lg:px-8">
                <hr className="border-t border-gray-200" />
            </div>
        </div>
    );
}
