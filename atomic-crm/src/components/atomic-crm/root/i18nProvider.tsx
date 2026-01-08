import { mergeTranslations } from "ra-core";
import polyglotI18nProvider from "ra-i18n-polyglot";
import englishMessages from "ra-language-english";
import dutchMessages from "ra-language-dutch";
import { raSupabaseEnglishMessages } from "ra-supabase-language-english";
import {
  crmEnglishMessages,
  crmDutchMessages,
  raSupabaseDutchMessages,
  supportedLocales,
  defaultLocale,
} from "@/i18n";

/**
 * Custom override for ra-supabase English messages
 * These override the default messages from the package
 */
const raSupabaseEnglishMessagesOverride = {
  "ra-supabase": {
    auth: {
      password_reset: "Check your emails for a Reset Password message.",
    },
  },
};

/**
 * Build the English messages by merging:
 * - React Admin base English messages
 * - Supabase auth English messages
 * - Custom Supabase overrides
 * - CRM-specific English messages
 */
const getEnglishMessages = () =>
  mergeTranslations(
    englishMessages,
    raSupabaseEnglishMessages,
    raSupabaseEnglishMessagesOverride,
    crmEnglishMessages
  );

/**
 * Build the Dutch messages by merging:
 * - React Admin base Dutch messages (from ra-language-dutch)
 * - Supabase auth Dutch messages (custom, no official package)
 * - CRM-specific Dutch messages
 */
const getDutchMessages = () =>
  mergeTranslations(dutchMessages, raSupabaseDutchMessages, crmDutchMessages);

/**
 * Get messages for a given locale
 * Returns English messages for unknown locales (fallback)
 */
const getMessagesForLocale = (locale: string) => {
  switch (locale) {
    case "nl":
      return getDutchMessages();
    case "en":
    default:
      return getEnglishMessages();
  }
};

// LocalStorage key - must match the one in useUserLocale.ts
const LOCALE_STORAGE_KEY = "crm_preferred_locale";

/**
 * Get initial locale from localStorage
 *
 * This runs BEFORE React renders, so it's safe from hook-related issues.
 * Returns the stored locale if valid, otherwise returns defaultLocale.
 */
function getInitialLocale(): string {
  try {
    const stored = localStorage.getItem(LOCALE_STORAGE_KEY);
    if (stored && supportedLocales.some((l) => l.locale === stored)) {
      return stored;
    }
  } catch {
    // localStorage not available (SSR or privacy mode)
  }
  return defaultLocale;
}

/**
 * i18n Provider for the CRM application
 *
 * Supports:
 * - English (en) - Default
 * - Dutch (nl)
 *
 * The provider uses polyglot for message interpolation and handles:
 * - React Admin core translations
 * - Supabase authentication translations
 * - Custom CRM-specific translations
 *
 * Initial locale is loaded from localStorage for instant language display.
 * When user changes language in Settings, it's saved to both localStorage
 * and database for persistence across sessions and devices.
 *
 * allowMissing: true allows the app to continue even if some
 * translation keys are missing (useful during development)
 */
export const i18nProvider = polyglotI18nProvider(
  getMessagesForLocale,
  getInitialLocale(), // Read from localStorage on init
  supportedLocales.map((l) => ({ locale: l.locale, name: l.name })),
  { allowMissing: true }
);
