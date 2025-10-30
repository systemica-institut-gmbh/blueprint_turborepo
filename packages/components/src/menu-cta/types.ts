import type { ReactNode } from "react";

export interface MenuCTAProps {
  content?: ReactNode;
  variant?: number;
  initialBgColor?: string;
  initialTextColor?: string;
  finalBgColor?: string;
  finalTextColor?: string;
  linkColor?: string;
  transitionDelay?: number;
  className?: string;
}

export interface CTAContent {
  text: ReactNode;
}
