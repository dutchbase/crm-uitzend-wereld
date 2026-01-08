import { Suspense, type ReactNode } from "react";
import { ErrorBoundary } from "react-error-boundary";
import { Notification } from "@/components/admin/notification";
import { Error } from "@/components/admin/error";
import { Skeleton } from "@/components/ui/skeleton";

import Header from "./Header";

/**
 * Main layout component for the CRM application.
 *
 * Provides the basic structure with:
 * - Header with navigation and user controls
 * - Main content area with error boundary and loading states
 * - Notification system
 *
 * Locale is initialized from localStorage in the i18nProvider,
 * not here, to avoid hook-related initialization issues.
 */
export const Layout = ({ children }: { children: ReactNode }) => (
  <>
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
