"use client";
import { useState, useMemo } from "react";
import { cn } from "@repo/ui/utils";
import {
    Accordion,
    AccordionContent,
    AccordionItem,
    Heading,
    Paragraph,
    Badge
} from "@repo/ui";
import { Plus, X } from "lucide-react";
import type { LucideIcon } from "lucide-react";

export interface FAQItem {
    question: string;
    answer: string;
    tags?: string[];
    category?: string;
    icon?: LucideIcon;
}

export interface FAQProps {
    title?: string;
    subtitle?: string;
    items: FAQItem[];
    className?: string;
    accordionClassName?: string;
    showCategoryFilter?: boolean;
}

export default function FAQ({
    title = "FAQs",
    subtitle,
    items = [],
    className,
    accordionClassName,
    showCategoryFilter = false,
}: FAQProps) {
    const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
    const [openItem, setOpenItem] = useState<string | null>(null);

    // Extract unique categories from items
    const categories = useMemo(() => {
        const cats = new Set<string>();
        items.forEach(item => {
            if (item.category) cats.add(item.category);
        });
        return Array.from(cats);
    }, [items]);

    // Filter items by selected category
    const filteredItems = useMemo(() => {
        if (!selectedCategory) return items;
        return items.filter(item => item.category === selectedCategory);
    }, [items, selectedCategory]);

    return (
        <section className={cn("w-full py-16", className)}>
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                {/* Two Column Layout */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
                    {/* Left Column - FAQs Title */}
                    <div className="lg:col-span-4">
                        <Heading
                            as="h1"
                            level="h1"
                            weight="bold"
                            textColor="primary"
                            className="text-7xl lg:text-8xl xl:text-9xl"
                        >
                            {title}
                        </Heading>
                        {subtitle && (
                            <Paragraph
                                size="base"
                                textColor="secondary"
                                className="mt-4"
                            >
                                {subtitle}
                            </Paragraph>
                        )}
                    </div>

                    {/* Right Column - Questions */}
                    <div className="lg:col-span-8">
                        {/* Category Filter */}
                        {showCategoryFilter && categories.length > 0 && (
                            <div className="mb-8 flex flex-wrap gap-3">
                                <Badge
                                    variant={selectedCategory === null ? "default" : "outline"}
                                    className="cursor-pointer transition-all hover:scale-105 text-base px-4 py-2"
                                    onClick={() => setSelectedCategory(null)}
                                >
                                    All
                                </Badge>
                                {categories.map((category) => (
                                    <Badge
                                        key={category}
                                        variant={selectedCategory === category ? "default" : "outline"}
                                        className="cursor-pointer transition-all hover:scale-105 text-base px-4 py-2"
                                        onClick={() => setSelectedCategory(category)}
                                    >
                                        {category}
                                    </Badge>
                                ))}
                            </div>
                        )}

                        {/* FAQ Accordion */}
                        <Accordion
                            type="single"
                            collapsible
                            value={openItem || undefined}
                            onValueChange={(value) => setOpenItem(typeof value === 'string' ? value : null)}
                            className={cn("w-full space-y-3", accordionClassName)}
                        >
                            {filteredItems.map((item, index) => {
                                const isOpen = openItem === `item-${index}`;
                                return (
                                    <AccordionItem
                                        key={`faq-item-${index}`}
                                        value={`item-${index}`}
                                        className={cn(
                                            "border rounded-lg px-6 transition-colors duration-200",
                                            isOpen ? "bg-slate-100" : "bg-gray-100"
                                        )}
                                    >
                                        <button
                                            className="flex items-center justify-between w-full py-4 text-left"
                                            onClick={() => setOpenItem(isOpen ? null : `item-${index}`)}
                                        >
                                            <Paragraph
                                                size="base"
                                                textColor="secondary"
                                                className="flex-1 pr-4"
                                            >
                                                {item.question}
                                            </Paragraph>
                                            {isOpen ? (
                                                <X className="h-5 w-5 shrink-0 text-foreground" />
                                            ) : (
                                                <Plus className="h-5 w-5 shrink-0 text-foreground" />
                                            )}
                                        </button>
                                        <AccordionContent>
                                            <Paragraph
                                                size="base"
                                                textColor="secondary"
                                                className="pt-2 pb-4"
                                            >
                                                {item.answer}
                                            </Paragraph>
                                        </AccordionContent>
                                    </AccordionItem>
                                );
                            })}
                        </Accordion>

                        {/* No Results Message */}
                        {filteredItems.length === 0 && (
                            <div className="text-center py-12">
                                <Paragraph size="lg" textColor="secondary">
                                    No FAQs found for the selected category.
                                </Paragraph>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </section>
    );
}
