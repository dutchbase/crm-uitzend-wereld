/* eslint-disable no-var */
/* eslint-disable @typescript-eslint/no-namespace */
import type { AuthProvider } from "ra-core";
import { supabaseAuthProvider } from "ra-supabase-core";

import { canAccess, type UserRole } from "../commons/canAccess";
import { supabase } from "./supabase";

// Extended user info including CRM role
export interface CrmUserInfo {
  id: string;
  first_name: string;
  last_name: string;
  avatar?: { src: string };
  role: UserRole;
  company_id: string | null;
  // Legacy field for backward compatibility
  administrator: boolean;
}

const baseAuthProvider = supabaseAuthProvider(supabase, {
  getIdentity: async () => {
    const userInfo = await getUserInfoFromCache();

    if (userInfo == null) {
      throw new Error();
    }

    return {
      id: userInfo.id,
      fullName: `${userInfo.first_name} ${userInfo.last_name}`,
      avatar: userInfo.avatar?.src,
      // Expose role and company_id for UI components
      role: userInfo.role,
      company_id: userInfo.company_id,
    };
  },
});

export async function getIsInitialized() {
  if (getIsInitialized._is_initialized_cache == null) {
    const { data } = await supabase.from("init_state").select("is_initialized");

    getIsInitialized._is_initialized_cache = data?.at(0)?.is_initialized > 0;
  }

  return getIsInitialized._is_initialized_cache;
}

export namespace getIsInitialized {
  export var _is_initialized_cache: boolean | null = null;
}

export const authProvider: AuthProvider = {
  ...baseAuthProvider,
  login: async (params) => {
    const result = await baseAuthProvider.login(params);
    // Clear cached user info on login
    cachedUserInfo = undefined;
    return result;
  },
  logout: async (params) => {
    // Clear cached user info on logout
    cachedUserInfo = undefined;
    return baseAuthProvider.logout(params);
  },
  checkAuth: async (params) => {
    // Users are on the set-password page, nothing to do
    if (
      window.location.pathname === "/set-password" ||
      window.location.hash.includes("#/set-password")
    ) {
      return;
    }
    // Users are on the forgot-password page, nothing to do
    if (
      window.location.pathname === "/forgot-password" ||
      window.location.hash.includes("#/forgot-password")
    ) {
      return;
    }
    // Users are on the sign-up page, nothing to do
    if (
      window.location.pathname === "/sign-up" ||
      window.location.hash.includes("#/sign-up")
    ) {
      return;
    }

    const isInitialized = await getIsInitialized();

    if (!isInitialized) {
      await supabase.auth.signOut();
      throw {
        redirectTo: "/sign-up",
        message: false,
      };
    }

    return baseAuthProvider.checkAuth(params);
  },
  canAccess: async (params) => {
    const isInitialized = await getIsInitialized();
    if (!isInitialized) return false;

    // Get the current user info with role
    const userInfo = await getUserInfoFromCache();
    if (userInfo == null) return false;

    // Use the role from user_roles table for access control
    return canAccess(userInfo.role, params);
  },
  getAuthorizationDetails(authorizationId: string) {
    return supabase.auth.oauth.getAuthorizationDetails(authorizationId);
  },
  approveAuthorization(authorizationId: string) {
    return supabase.auth.oauth.approveAuthorization(authorizationId);
  },
  denyAuthorization(authorizationId: string) {
    return supabase.auth.oauth.denyAuthorization(authorizationId);
  },
};

let cachedUserInfo: CrmUserInfo | undefined;

/**
 * Get user info from cache or fetch from database.
 * Combines data from:
 * - Supabase Auth session (user_id)
 * - sales table (name, avatar, administrator for legacy)
 * - user_roles table (role, company_id for PRD roles)
 */
const getUserInfoFromCache = async (): Promise<CrmUserInfo | undefined> => {
  if (cachedUserInfo != null) return cachedUserInfo;

  const { data: dataSession, error: errorSession } =
    await supabase.auth.getSession();

  // Shouldn't happen after login but just in case
  if (dataSession?.session?.user == null || errorSession) {
    return undefined;
  }

  const userId = dataSession.session.user.id;

  // Fetch sales record for name and avatar
  const { data: dataSale, error: errorSale } = await supabase
    .from("sales")
    .select("id, first_name, last_name, avatar, administrator")
    .match({ user_id: userId })
    .single();

  // Shouldn't happen either as all users are sales but just in case
  if (dataSale == null || errorSale) {
    return undefined;
  }

  // Fetch role from user_roles table
  const { data: dataRole } = await supabase
    .from("user_roles")
    .select("role, company_id")
    .eq("user_id", userId)
    .single();

  // Determine role: prefer user_roles, fall back to sales.administrator
  let role: UserRole;
  let companyId: string | null = null;

  if (dataRole) {
    role = dataRole.role as UserRole;
    companyId = dataRole.company_id;
  } else {
    // Fallback: use sales.administrator for legacy compatibility
    role = dataSale.administrator ? "admin" : "internal_recruiter";
  }

  cachedUserInfo = {
    id: dataSale.id,
    first_name: dataSale.first_name,
    last_name: dataSale.last_name,
    avatar: dataSale.avatar,
    role,
    company_id: companyId,
    administrator: dataSale.administrator,
  };

  return cachedUserInfo;
};

/**
 * Export helper to get current user's role (for use in components)
 */
export const getCurrentUserRole = async (): Promise<UserRole | null> => {
  const userInfo = await getUserInfoFromCache();
  return userInfo?.role ?? null;
};

/**
 * Export helper to get current user's company_id (for agency users)
 */
export const getCurrentUserCompanyId = async (): Promise<string | null> => {
  const userInfo = await getUserInfoFromCache();
  return userInfo?.company_id ?? null;
};

/**
 * Export helper to clear cached user info (for testing/logout)
 */
export const clearUserCache = () => {
  cachedUserInfo = undefined;
};
