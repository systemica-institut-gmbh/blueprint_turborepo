"use client";

import { cn } from "@repo/ui/utils";

export interface FeatureItem {
    title: string;
    description: string;
}

export interface TextFeatureProps {
    mainText?: string;
    features?: FeatureItem[];
    className?: string;
    textClassName?: string;
    featureClassName?: string;
}

export default function TextFeature({
    mainText = "We believe that in a world where passengers have become numbers, a personal approach is key to ensure you get the most out of your flying experience.",
    features = [
        {
            title: "Flexible Solutions",
            description: "Stop depending on airlines. Fly on your own terms or join our exclusive shared flights."
        },
        {
            title: "Smart Quotes",
            description: "Know what you are paying for. No hidden fees. No overpromises. Flights suitable for your needs."
        },
        {
            title: "Fully Customizable",
            description: "Tailor every aspect of your journey to match your preferences and requirements."
        },
        {
            title: "Personalization",
            description: "Experience a service designed around you, not the other way around."
        }
    ],
    className,
    textClassName,
    featureClassName,
}: TextFeatureProps) {
    return (
        <section className={cn("w-full bg-white py-16 lg:py-24", className)}>
            <div className="mx-auto max-w-7xl px-6 lg:px-8">
                <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-16">
                    {/* Main Text - Left */}
                    <div className="lg:col-span-5">
                        <h2 className={cn(
                            "text-4xl font-medium tracking-tighter lg:text-5xl xl:text-6xl",
                            textClassName
                        )}>
                            {mainText}
                        </h2>
                    </div>

                    {/* Features Grid - Right */}
                    <div className="lg:col-span-7">
                        <div className="grid grid-cols-1 gap-12 sm:grid-cols-2 sm:gap-8 lg:gap-12">
                            {features.map((feature, index) => (
                                <div key={index} className={cn(featureClassName)}>
                                    {/* Horizontal Line */}
                                    <div className="border-t border-black" />

                                    {/* Title */}
                                    <h3 className="mt-6 text-2xl font-bold leading-7 tracking-tight text-foreground">
                                        {feature.title}
                                    </h3>

                                    {/* Description */}
                                    <p className="mt-6 text-xl leading-6 tracking-tight text-gray-500">
                                        {feature.description}
                                    </p>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}
