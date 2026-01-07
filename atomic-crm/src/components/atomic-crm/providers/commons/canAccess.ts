// FIXME: This should be exported from the ra-core package
type CanAccessParams<
  RecordType extends Record<string, any> = Record<string, any>,
> = {
  action: string;
  resource: string;
  record?: RecordType;
};

// PRD Roles: admin, internal_recruiter, call_agent, agency_user, read_only
export type UserRole =
  | "admin"
  | "internal_recruiter"
  | "call_agent"
  | "agency_user"
  | "read_only";

// Role-based resource access matrix
const RESOURCE_ACCESS: Record<
  string,
  { actions: string[]; roles: UserRole[] }[]
> = {
  // Original Atomic CRM resources
  sales: [{ actions: ["*"], roles: ["admin"] }],
  contacts: [{ actions: ["*"], roles: ["admin", "internal_recruiter"] }],
  companies: [{ actions: ["*"], roles: ["admin", "internal_recruiter"] }],
  deals: [{ actions: ["*"], roles: ["admin", "internal_recruiter"] }],
  tasks: [
    { actions: ["*"], roles: ["admin", "internal_recruiter", "call_agent"] },
  ],
  contactNotes: [
    { actions: ["*"], roles: ["admin", "internal_recruiter", "call_agent"] },
  ],
  dealNotes: [{ actions: ["*"], roles: ["admin", "internal_recruiter"] }],
  tags: [
    {
      actions: ["list", "show"],
      roles: [
        "admin",
        "internal_recruiter",
        "call_agent",
        "agency_user",
        "read_only",
      ],
    },
    { actions: ["create", "edit", "delete"], roles: ["admin", "internal_recruiter"] },
  ],

  // Custom CRM resources
  candidates: [
    {
      actions: ["list", "show"],
      roles: [
        "admin",
        "internal_recruiter",
        "call_agent",
        "agency_user",
        "read_only",
      ],
    },
    {
      actions: ["create", "edit"],
      roles: ["admin", "internal_recruiter", "call_agent"],
    },
    { actions: ["delete"], roles: ["admin"] },
  ],
  vacancies: [
    {
      actions: ["list", "show"],
      roles: [
        "admin",
        "internal_recruiter",
        "call_agent",
        "agency_user",
        "read_only",
      ],
    },
    {
      actions: ["create", "edit", "delete"],
      roles: ["admin", "internal_recruiter", "agency_user"],
    },
  ],
  crm_companies: [
    {
      actions: ["list", "show"],
      roles: ["admin", "internal_recruiter", "call_agent"],
    },
    { actions: ["create", "edit", "delete"], roles: ["admin"] },
  ],
  branches: [
    {
      actions: ["list", "show"],
      roles: [
        "admin",
        "internal_recruiter",
        "call_agent",
        "agency_user",
        "read_only",
      ],
    },
    { actions: ["create", "edit", "delete"], roles: ["admin"] },
  ],
  professions: [
    {
      actions: ["list", "show"],
      roles: [
        "admin",
        "internal_recruiter",
        "call_agent",
        "agency_user",
        "read_only",
      ],
    },
    { actions: ["create", "edit", "delete"], roles: ["admin"] },
  ],
  candidate_statuses: [
    {
      actions: ["list", "show"],
      roles: [
        "admin",
        "internal_recruiter",
        "call_agent",
        "agency_user",
        "read_only",
      ],
    },
    { actions: ["create", "edit", "delete"], roles: ["admin"] },
  ],
  candidate_visibility: [
    {
      actions: ["list", "show"],
      roles: ["admin", "internal_recruiter", "agency_user"],
    },
    { actions: ["create"], roles: ["admin", "internal_recruiter", "agency_user"] },
    { actions: ["edit"], roles: ["admin", "internal_recruiter"] },
  ],
  crm_activities: [
    {
      actions: ["list", "show"],
      roles: [
        "admin",
        "internal_recruiter",
        "call_agent",
        "agency_user",
        "read_only",
      ],
    },
    {
      actions: ["create"],
      roles: ["admin", "internal_recruiter", "call_agent"],
    },
    { actions: ["edit", "delete"], roles: ["admin"] },
  ],
  matching: [
    { actions: ["list", "show"], roles: ["admin", "internal_recruiter"] },
  ],
  unlock_requests: [
    { actions: ["list", "show", "edit"], roles: ["admin", "internal_recruiter"] },
  ],
  // Admin Settings - only accessible to admins
  admin_settings: [
    { actions: ["list", "show"], roles: ["admin"] },
  ],
  // User roles management - admin only
  user_roles: [
    { actions: ["list", "show"], roles: ["admin", "internal_recruiter"] },
    { actions: ["create", "edit", "delete"], roles: ["admin"] },
  ],
  // Audit logs - admin only
  audit_log: [
    { actions: ["list", "show"], roles: ["admin"] },
  ],
};

export const canAccess = <
  RecordType extends Record<string, any> = Record<string, any>,
>(
  role: string,
  params: CanAccessParams<RecordType>,
): boolean => {
  const userRole = role as UserRole;

  // Admin has full access
  if (userRole === "admin") {
    return true;
  }

  const resourceAccess = RESOURCE_ACCESS[params.resource];

  // If resource is not in the matrix, deny by default for non-admins
  if (!resourceAccess) {
    return false;
  }

  // Check if any access rule matches
  return resourceAccess.some((rule) => {
    const actionMatches =
      rule.actions.includes("*") || rule.actions.includes(params.action);
    const roleMatches = rule.roles.includes(userRole);
    return actionMatches && roleMatches;
  });
};

// Helper to check if user is internal (admin or internal_recruiter)
export const isInternalRole = (role: UserRole): boolean => {
  return role === "admin" || role === "internal_recruiter";
};

// Helper to check if user can enrich candidates (admin, internal_recruiter, call_agent)
export const canEnrichCandidates = (role: UserRole): boolean => {
  return ["admin", "internal_recruiter", "call_agent"].includes(role);
};

// Helper to check if user can unlock candidates (admin, internal_recruiter)
export const canUnlockCandidates = (role: UserRole): boolean => {
  return ["admin", "internal_recruiter"].includes(role);
};
