import { useEffect } from "react";
import { useGetIdentity, useLocaleState, useGetOne } from "ra-core";
import { defaultLocale, type SupportedLocale } from "@/i18n";

/**
 * Hook that loads and applies the user's preferred locale from their profile.
 *
 * This hook:
 * 1. Fetches the user's identity
 * 2. Loads their sales record to get preferred_locale
 * 3. Applies the locale to the React Admin i18n state
 *
 * Should be used in a component that renders after authentication,
 * such as the main Layout component.
 */
export function useUserLocale() {
  const { identity, isLoading: identityLoading } = useGetIdentity();
  const [currentLocale, setLocale] = useLocaleState();

  // Fetch the user's sales record to get their preferred locale
  const { data: userData, isLoading: userLoading } = useGetOne(
    "sales",
    { id: identity?.id },
    { enabled: !!identity?.id }
  );

  useEffect(() => {
    // Wait until we have the user data
    if (identityLoading || userLoading || !userData) {
      return;
    }

    // Get the user's preferred locale, fallback to default
    const preferredLocale = (userData.preferred_locale as SupportedLocale) || defaultLocale;

    // Only update if different from current locale
    if (preferredLocale !== currentLocale) {
      setLocale(preferredLocale);
    }
  }, [userData, identityLoading, userLoading, currentLocale, setLocale]);

  return {
    isLoading: identityLoading || userLoading,
    currentLocale,
    preferredLocale: userData?.preferred_locale as SupportedLocale | undefined,
  };
}
