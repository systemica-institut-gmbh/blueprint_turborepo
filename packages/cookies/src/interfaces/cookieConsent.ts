import { Types } from "mongoose";

export interface CookieConsentInput {
  essential: string[]; // e.g. ['xsrf-token', 'session']
  external: CookieCategoryPreferences;
  policyVersion: string;
  source?: "manual" | "banner" | "api";
}

export interface CookieCategoryPreferences {
  accepted: string[];
  declined: string[];
}

export interface CookieConsent {
  userId: Types.ObjectId;
  essential: string[];
  external: CookieCategoryPreferences;
  acceptedAt: Date;
  updatedAt: Date;
  version: number;
  source: "manual" | "default" | "imported" | "migrated";
}
