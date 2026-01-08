import { useEffect, useState } from "react";
import { useGetIdentity, useLocaleState, useGetOne, useAuthState } from "ra-core";
import { defaultLocale, type SupportedLocale, supportedLocales } from "@/i18n";

// LocalStorage key for storing the user's locale preference
const LOCALE_STORAGE_KEY = "crm_preferred_locale";

/**
 * Get locale from localStorage
 * Returns the stored locale if valid, otherwise returns defaultLocale
 */
function getLocaleFromStorage(): SupportedLocale {
  try {
    const stored = localStorage.getItem(LOCALE_STORAGE_KEY);
    if (stored && supportedLocales.some((l) => l.locale === stored)) {
      return stored as SupportedLocale;
    }
  } catch {
    // localStorage not available or error reading
  }
  return defaultLocale;
}

/**
 * Save locale to localStorage
 */
export function saveLocaleToStorage(locale: SupportedLocale): void {
  try {
    localStorage.setItem(LOCALE_STORAGE_KEY, locale);
  } catch {
    // localStorage not available or error writing
  }
}

/**
 * Hook that loads and applies the user's preferred locale from their profile.
 *
 * This hook:
 * 1. Immediately loads locale from localStorage (fast, no network)
 * 2. When authenticated, fetches user's saved preference from database
 * 3. Syncs database preference to localStorage for future fast loads
 * 4. Handles errors gracefully - falls back to localStorage if database fails
 *
 * Should be used in a component that renders after authentication,
 * such as the main Layout component.
 */
export function useUserLocale() {
  const [isReady, setIsReady] = useState(false);
  const [currentLocale, setLocale] = useLocaleState();

  // Check if user is authenticated - only then do we try to fetch from database
  const { authenticated, isLoading: authLoading } = useAuthState();

  // Get identity only if authenticated
  const { identity, isLoading: identityLoading } = useGetIdentity();

  // Fetch the user's sales record to get their preferred locale
  // Only enabled when we have a valid identity ID AND we're authenticated
  const { data: userData, isLoading: userLoading, error } = useGetOne(
    "sales",
    { id: identity?.id },
    {
      enabled: !!identity?.id && authenticated === true && !authLoading,
      // Don't throw on error - we'll handle it gracefully
      retry: false,
    }
  );

  // On mount: load locale from localStorage immediately
  useEffect(() => {
    const storedLocale = getLocaleFromStorage();
    if (storedLocale !== currentLocale) {
      setLocale(storedLocale);
    }
    setIsReady(true);
  }, []); // Only run once on mount

  // When user data loads from database, sync locale
  useEffect(() => {
    // Wait until we have the user data
    if (authLoading || identityLoading || userLoading || !userData) {
      return;
    }

    // Get the user's preferred locale from database
    const preferredLocale =
      (userData.preferred_locale as SupportedLocale) || defaultLocale;

    // Update locale state if different
    if (preferredLocale !== currentLocale) {
      setLocale(preferredLocale);
    }

    // Sync to localStorage for future fast loads
    saveLocaleToStorage(preferredLocale);
  }, [
    userData,
    authLoading,
    identityLoading,
    userLoading,
    currentLocale,
    setLocale,
  ]);

  // Handle database errors - just use localStorage fallback
  useEffect(() => {
    if (error) {
      console.warn(
        "Failed to load user locale preference from database, using localStorage fallback"
      );
    }
  }, [error]);

  return {
    isLoading: !isReady || authLoading || identityLoading || userLoading,
    isReady,
    currentLocale,
    preferredLocale: userData?.preferred_locale as SupportedLocale | undefined,
    error,
  };
}
