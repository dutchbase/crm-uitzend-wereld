import { mergeTranslations } from "ra-core";
import polyglotI18nProvider from "ra-i18n-polyglot";
import englishMessages from "ra-language-english";
import dutchMessages from "ra-language-dutch";
import {
  crmEnglishMessages,
  crmDutchMessages,
  raSupabaseDutchMessages,
  supportedLocales,
  defaultLocale,
} from "@/i18n";

/**
 * Get messages for a given locale
 * This is a simplified version for the admin wrapper
 */
const getMessagesForLocale = (locale: string) => {
  switch (locale) {
    case "nl":
      return mergeTranslations(
        dutchMessages,
        raSupabaseDutchMessages,
        crmDutchMessages
      );
    case "en":
    default:
      return mergeTranslations(englishMessages, crmEnglishMessages);
  }
};

/**
 * Default i18n Provider for the Admin wrapper
 *
 * Supports:
 * - English (en) - Default
 * - Dutch (nl)
 */
export const i18nProvider = polyglotI18nProvider(
  getMessagesForLocale,
  defaultLocale,
  supportedLocales.map((l) => ({ locale: l.locale, name: l.name })),
  { allowMissing: true }
);
