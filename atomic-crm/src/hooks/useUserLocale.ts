import { type SupportedLocale } from "@/i18n";

// LocalStorage key for storing the user's locale preference
// Must match the key used in i18nProvider.tsx
const LOCALE_STORAGE_KEY = "crm_preferred_locale";

/**
 * Save locale to localStorage
 *
 * Call this when the user changes their language preference in Settings.
 * The i18nProvider reads from localStorage on app initialization,
 * so the next time the app loads it will use this saved preference.
 *
 * @param locale - The locale to save (e.g., 'en', 'nl')
 */
export function saveLocaleToStorage(locale: SupportedLocale): void {
  try {
    localStorage.setItem(LOCALE_STORAGE_KEY, locale);
  } catch {
    // localStorage not available or error writing (e.g., privacy mode)
  }
}
