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
        <section className={"grid w-full gap-8"}>
            {/* Hero content - grid layout on all screens */}
            <div className={"grid grid-cols-1 gap-6 lg:grid-cols-2 lg:gap-8 lg:items-center"}>
                <Heading
                    as="h1"
                    level="h1"
                    weight="medium"
                    textColor="primary"
                    className={cn(
                        "w-full py-3 text-left font-bold tracking-tight",
                        "[font-size:40px] [line-height:45px]",
                        "md:[font-size:48px] md:[line-height:54px]",
                        "lg:[font-size:60px] lg:[line-height:75px]"
                    )}
                    style={{
                        fontFamily: 'var(--font-source-serif-4)',
                        fontWeight: 700
                    }}
                >
                    {animatedText && <TypewriterText text={animatedText} />}
                </Heading>

                <div className={"relative w-full"}>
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

            {/* Text content - grid layout on all screens */}
            {(desktopContent || mobileContent) && (
                <div className={"text-text-secondary"}>
                    {/* Desktop: 2 columns, Mobile: 1 column */}
                    <div className={"grid grid-cols-1 gap-8 lg:grid-cols-2"}>
                        {/* Show desktopContent on desktop, mobileContent on mobile */}
                        <div className={"hidden lg:contents"}>{desktopContent}</div>
                        <div className={"lg:hidden"}>{mobileContent}</div>
                    </div>
                </div>
            )}
        </section>
    );
}
