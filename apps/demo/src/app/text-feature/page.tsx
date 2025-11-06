"use client";

import { TextFeature } from '@repo/components';

export default function TextFeaturePage() {
  return (
    <div className="min-h-screen bg-white">
      <TextFeature
        mainText="We believe that in a world where passengers have become numbers, a personal approach is key to ensure you get the most out of your flying experience."
        features={[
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
        ]}
      />
    </div>
  );
}
