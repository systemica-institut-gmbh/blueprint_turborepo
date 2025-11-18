"use client";

import { Paragraph } from '@repo/ui';
import { HeroSection } from '@repo/components';

export default function HomePage() {
  return (
    <div className="min-h-screen">
      {/* Hero Section Component */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-20 pb-32">
        <HeroSection
          firstLine="Complete Design System"
          secondLine="for Modern Web Applications"
          firstLineColor="#000000"
          secondLineColor="oklch(0.709 0.01 56.259)"
          imageSrc="/home/rotter-kollegen-home.webp"
          imageAlt="Blueprint Design System - Modern component library showcase"
          imageWidth={640}
          imageHeight={427}
          desktopContent={
            <>
              <Paragraph size="lg" textColor="secondary" className="leading-relaxed">
                Herausforderungen, Schwierigkeiten und Krisen gehören zu unserem Leben. Gelingt die Anpassung
                oder Bewältigung nicht aus eigener Kraft, können daraus behandlungswürdige psychische Störungen
                entstehen, die zusätzlicher Unterstützung und Begleitung bedürfen.
              </Paragraph>
              <Paragraph size="lg" textColor="secondary" className="leading-relaxed">
                Herausforderungen, Schwierigkeiten und Krisen gehören zu unserem Leben. Gelingt die Anpassung
                oder Bewältigung nicht aus eigener Kraft, können daraus behandlungswürdige psychische Störungen
                entstehen, die zusätzlicher Unterstützung und Begleitung bedürfen.
              </Paragraph>
            </>
          }
          mobileContent={
            <>
              <Paragraph size="lg" textColor="secondary" className="leading-relaxed">
                Herausforderungen, Schwierigkeiten und Krisen gehören zu unserem Leben. Gelingt die Anpassung
                oder Bewältigung nicht aus eigener Kraft, können daraus behandlungswürdige psychische Störungen
                entstehen, die zusätzlicher Unterstützung und Begleitung bedürfen.
              </Paragraph>
            </>
          }
        />
      </div>
    </div>
  );
}
