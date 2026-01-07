/**
 * i18n translations index
 * 
 * This file exports all translation resources for the application.
 * 
 * Supported languages:
 * - English (en) - Default
 * - Dutch (nl)
 */

export { crmEnglishMessages } from "./en";
export { crmDutchMessages, raSupabaseDutchMessages } from "./nl";

// Language configuration
export const supportedLocales = [
  { locale: "en", name: "English" },
  { locale: "nl", name: "Nederlands" },
] as const;

export type SupportedLocale = (typeof supportedLocales)[number]["locale"];

export const defaultLocale: SupportedLocale = "en";
