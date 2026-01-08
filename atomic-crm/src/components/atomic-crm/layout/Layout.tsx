import { Suspense, type ReactNode, Component, type ErrorInfo } from "react";
import { ErrorBoundary } from "react-error-boundary";
import { Notification } from "@/components/admin/notification";
import { Error } from "@/components/admin/error";
import { Skeleton } from "@/components/ui/skeleton";
import { useUserLocale } from "@/hooks/useUserLocale";

import Header from "./Header";

/**
 * Silent error boundary for non-critical components
 *
 * This boundary catches errors and renders nothing instead of crashing.
 * Used for components like UserLocaleLoader where errors should be
 * handled gracefully without affecting the rest of the app.
 */
class SilentErrorBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean }
> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    // Log the error but don't crash the app
    console.warn(
      "UserLocaleLoader error (non-critical, using fallback):",
      error.message
    );
    if (process.env.NODE_ENV === "development") {
      console.debug("Error details:", errorInfo);
    }
  }

  render(): ReactNode {
    if (this.state.hasError) {
      // Render nothing - the locale loading will use localStorage fallback
      return null;
    }
    return this.props.children;
  }
}

/**
 * UserLocaleLoader component
 *
 * This component loads and applies the user's preferred locale.
 * It's a separate component to avoid re-rendering the entire layout
 * when the locale state changes.
 *
 * Wrapped in SilentErrorBoundary because it may fail during app
 * initialization before Router context is available.
 */
const UserLocaleLoader = () => {
  // This hook loads the user's preferred locale and applies it
  // It handles errors gracefully and falls back to localStorage
  useUserLocale();
  return null;
};

export const Layout = ({ children }: { children: ReactNode }) => (
  <>
    {/* Load user's preferred locale on mount - wrapped in silent error boundary */}
    <SilentErrorBoundary>
      <UserLocaleLoader />
    </SilentErrorBoundary>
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
