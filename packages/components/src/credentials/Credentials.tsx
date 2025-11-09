"use client";

import { cn } from "@repo/ui/utils";
import { useState, useEffect, useRef } from "react";

export interface Testimonial {
    image: string;
    quote: string;
    name: string;
    role: string;
    imageAlt?: string;
}

export interface CredentialsProps {
    heading?: string;
    subheading?: string;
    testimonials?: Testimonial[];
    className?: string;
    headingClassName?: string;
    subheadingClassName?: string;
    cardClassName?: string;
    autoScroll?: boolean;
    scrollInterval?: number;
}

export default function Credentials({
    heading = "Unzufriedene Eigentümer wechseln.",
    subheading = "Bei Buena bleiben sie.",
    testimonials = [
        {
            image: "/testimonial-1.jpg",
            quote: "Bei der alten Verwaltung ging ständig was unter. Buena hat das ganz anders im Griff.",
            name: "Sebastian Koch",
            role: "Eigentümer, Landshut",
            imageAlt: "Sebastian Koch testimonial"
        },
        {
            image: "/testimonial-2.jpg",
            quote: "Ich hätte nicht gedacht, dass eine Verwaltung so unkompliziert funktionieren kann. Mit Buena läuft alles digital – und wenn mal was ist, bekommt man schnell Antwort.",
            name: "Claudia Berger",
            role: "Eigentümerin, Berlin",
            imageAlt: "Claudia Berger testimonial"
        },
        {
            image: "/testimonial-3.jpg",
            quote: "Klare Kommunikation, keine versteckten Kosten. So muss Hausverwaltung heute sein.",
            name: "Jan Müller",
            role: "Eigentümer, Lüneburg",
            imageAlt: "Jan Müller testimonial"
        },
        {
            image: "/testimonial-4.jpg",
            quote: "Die digitale Verwaltung macht alles so viel einfacher. Endlich habe ich alle Dokumente an einem Ort.",
            name: "Anna Schmidt",
            role: "Eigentümerin, München",
            imageAlt: "Anna Schmidt testimonial"
        },
        {
            image: "/testimonial-5.jpg",
            quote: "Professionell, transparent und immer erreichbar. Besser geht es nicht.",
            name: "Thomas Weber",
            role: "Eigentümer, Hamburg",
            imageAlt: "Thomas Weber testimonial"
        },
        {
            image: "/testimonial-6.jpg",
            quote: "Nach Jahren mit der alten Verwaltung endlich eine moderne Lösung. Bin sehr zufrieden.",
            name: "Maria Hoffmann",
            role: "Eigentümerin, Frankfurt",
            imageAlt: "Maria Hoffmann testimonial"
        }
    ],
    className,
    headingClassName,
    subheadingClassName,
    cardClassName,
    autoScroll = true,
    scrollInterval = 5000,
}: CredentialsProps) {
    const [centerIndex, setCenterIndex] = useState(1); // Start with center item
    const scrollContainerRef = useRef<HTMLDivElement>(null);
    const [isPaused, setIsPaused] = useState(false);

    // Duplicate testimonials for infinite scroll
    const duplicatedTestimonials = [...testimonials, ...testimonials, ...testimonials];

    useEffect(() => {
        if (!autoScroll || isPaused) return;

        const interval = setInterval(() => {
            setCenterIndex((prev) => {
                const next = prev + 1;
                // Reset to beginning of second set when reaching end of second set
                if (next >= testimonials.length * 2) {
                    return testimonials.length;
                }
                return next;
            });
        }, scrollInterval);

        return () => clearInterval(interval);
    }, [autoScroll, scrollInterval, isPaused, testimonials.length]);

    useEffect(() => {
        if (scrollContainerRef.current) {
            const container = scrollContainerRef.current;
            const cardWidth = container.scrollWidth / duplicatedTestimonials.length;
            const scrollPosition = cardWidth * centerIndex - (container.clientWidth / 2) + (cardWidth / 2);

            container.scrollTo({
                left: scrollPosition,
                behavior: 'smooth',
            });
        }
    }, [centerIndex, duplicatedTestimonials.length]);

    return (
        <section className={cn("w-full overflow-hidden bg-black py-16 lg:py-24", className)}>
            <div className="mx-auto max-w-7xl px-6 lg:px-8">
                {/* Heading Section */}
                <div className="mb-12 lg:mb-16">
                    <h2 className={cn(
                        "text-4xl font-medium tracking-tight text-white lg:text-5xl xl:text-6xl",
                        headingClassName
                    )}>
                        {heading}
                    </h2>
                    <p className={cn(
                        "mt-2 text-4xl font-light tracking-tight text-gray-400 lg:text-5xl xl:text-6xl",
                        subheadingClassName
                    )}>
                        {subheading}
                    </p>
                </div>

                {/* Testimonials Horizontal Scroll */}
                <div className="relative -mx-6 md:mx-0">
                    <div
                        ref={scrollContainerRef}
                        className="flex gap-5 overflow-x-auto md:overflow-x-hidden scrollbar-hide lg:gap-6 px-6 md:px-0 snap-x snap-mandatory"
                        onMouseEnter={() => setIsPaused(true)}
                        onMouseLeave={() => setIsPaused(false)}
                    >
                        {duplicatedTestimonials.map((testimonial, index) => {
                            const isCenter = index === centerIndex;

                            return (
                                <div
                                    key={index}
                                    className={cn(
                                        "flex-shrink-0 transition-all duration-700 ease-in-out snap-center",
                                        "w-[75vw] md:w-[calc((100%-20px)/2)] lg:w-[calc((100%-48px)/3)]",
                                        !isCenter && "md:blur-[1px] md:opacity-70",
                                        cardClassName
                                    )}
                                    onClick={() => setCenterIndex(index)}
                                >
                                {/* Image Card with Quote */}
                                <div className="group relative overflow-hidden rounded-lg h-[550px] lg:h-[600px] cursor-pointer">
                                    {/* Background Image */}
                                    <img
                                        src={testimonial.image}
                                        alt={testimonial.imageAlt || `${testimonial.name} testimonial`}
                                        className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                                    />

                                    {/* Gradient Overlay */}
                                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/40 to-black/20" />

                                    {/* Quote - centered on image */}
                                    <div className="relative flex h-full items-center justify-center p-8 lg:p-12">
                                        <p
                                            className="text-center text-white"
                                            style={{
                                                fontSize: '24px',
                                                lineHeight: '32px',
                                                fontFamily: 'var(--font-source-serif-4), serif'
                                            }}
                                        >
                                            {testimonial.quote}
                                        </p>
                                    </div>
                                </div>

                                {/* Name and Role - Below Image */}
                                <div className="mt-5">
                                    <h3 className="font-semibold text-white" style={{ fontSize: '16px', lineHeight: '16px' }}>
                                        {testimonial.name}
                                    </h3>
                                    <p className="text-gray-400" style={{ fontSize: '16px', lineHeight: '16px' }}>
                                        {testimonial.role}
                                    </p>
                                </div>
                            </div>
                        );
                    })}
                    </div>
                </div>
            </div>
        </section>
    );
}
