"use client";
import React from "react";
import { cn } from "@repo/ui/utils";
import { Heading } from "@repo/ui";
import { TypewriterText } from "../common";

export interface HeroSectionProps {
    animatedText: string;
    imageSrc?: string;
    imageAlt?: string;
    imageWidth?: number;
    imageHeight?: number;
    desktopContent?: React.ReactNode;
    mobileContent?: React.ReactNode;
}

export default function HeroSection({
    animatedText,
    imageSrc = "/hero-image.webp",
    imageAlt = "Hero section image",
    imageWidth = 640,
    imageHeight = 427,
    desktopContent,
    mobileContent,
}: HeroSectionProps) {
    return (
        <section className={"grid w-full"}>
            <div
                className={
                    "mt-16 flex flex-col items-center justify-center gap-4 overflow-hidden md:mt-6 lg:flex-row lg:gap-8"
                }
            >
                <Heading
                    as="h1"
                    level="h1"
                    weight="medium"
                    textColor="primary"
                    className={cn(
                        "h-[254px] w-full py-3 text-left text-3xl sm:h-[184px] md:h-auto md:pb-10 md:text-4xl lg:mt-16 lg:max-w-[50%] lg:text-6xl"
                    )}
                >
                    {animatedText && <TypewriterText text={animatedText} />}
                </Heading>

                <div className={"relative w-full place-content-end lg:max-w-[50%]"}>
                    {/* Fixed height container with aspect ratio to prevent CLS */}
                    <div className="relative h-[20rem] w-full overflow-hidden rounded-lg md:h-[24rem] lg:h-[32rem]">
                        <img
                            src={imageSrc}
                            alt={imageAlt}
                            width={imageWidth}
                            height={imageHeight}
                            className="absolute inset-0 h-full w-full object-cover object-center"
                            loading="eager"
                        />
                    </div>
                </div>
            </div>

            {/* Desktop content section */}
            {desktopContent && (
                <div className={"text-text-secondary hidden lg:block"}>
                    <div className={"mt-5 flex gap-8"}>{desktopContent}</div>
                </div>
            )}

            {/* Mobile content section */}
            {mobileContent && <div className={"mt-12 block space-y-4 lg:mt-0 lg:hidden"}>{mobileContent}</div>}
        </section>
    );
}
