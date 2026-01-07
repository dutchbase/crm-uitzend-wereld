import { Suspense, type ReactNode } from "react";
import { ErrorBoundary } from "react-error-boundary";
import { Notification } from "@/components/admin/notification";
import { Error } from "@/components/admin/error";
import { Skeleton } from "@/components/ui/skeleton";
import { useUserLocale } from "@/hooks/useUserLocale";

import Header from "./Header";

/**
 * UserLocaleLoader component
 * 
 * This component loads and applies the user's preferred locale.
 * It's a separate component to avoid re-rendering the entire layout
 * when the locale state changes.
 */
const UserLocaleLoader = () => {
  // This hook loads the user's preferred locale and applies it
  useUserLocale();
  return null;
};

export const Layout = ({ children }: { children: ReactNode }) => (
  <>
    {/* Load user's preferred locale on mount */}
    <UserLocaleLoader />
    <Header />
    <main className="max-w-screen-xl mx-auto pt-4 px-4" id="main-content">
      <ErrorBoundary FallbackComponent={Error}>
        <Suspense fallback={<Skeleton className="h-12 w-12 rounded-full" />}>
          {children}
        </Suspense>
      </ErrorBoundary>
    </main>
    <Notification />
  </>
);
