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
 * allowMissing: true allows the app to continue even if some
 * translation keys are missing (useful during development)
 */
export const i18nProvider = polyglotI18nProvider(
  getMessagesForLocale,
  defaultLocale,
  supportedLocales.map((l) => ({ locale: l.locale, name: l.name })),
  { allowMissing: true }
);
