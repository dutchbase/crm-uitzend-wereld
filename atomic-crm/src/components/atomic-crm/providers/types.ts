import type { DataProvider, Identifier } from "ra-core";
import type { CrmActivity } from "../types/activities";

// Extended DataProvider with custom CRM methods
export interface CrmDataProvider extends DataProvider {
  // Signup and user management
  signUp: (data: {
    email: string;
    password: string;
    first_name: string;
    last_name: string;
  }) => Promise<{ id: string; email: string }>;
  salesCreate: (data: unknown) => Promise<unknown>;
  salesUpdate: (id: Identifier, data: unknown) => Promise<unknown>;
  updatePassword: (id: Identifier) => Promise<boolean>;

  // Deals
  unarchiveDeal: (deal: unknown) => Promise<unknown>;

  // Activity log (original)
  getActivityLog: (companyId?: Identifier) => Promise<unknown[]>;

  // Initialized check
  isInitialized: () => Promise<boolean>;

  // Contact merging
  mergeContacts: (sourceId: Identifier, targetId: Identifier) => Promise<unknown>;

  // CRM Activities
  getCrmActivities: (
    entityType: string,
    entityId: Identifier
  ) => Promise<CrmActivity[]>;
  createCrmActivity: (activity: {
    entity_type: string;
    entity_id: string;
    activity_type: string;
    summary: string;
    description?: string;
    metadata?: Record<string, unknown>;
  }) => Promise<CrmActivity>;

  // Unlock workflow
  getUnlockRequests: () => Promise<
    Array<{
      id: string;
      candidate_id: string;
      company_id: string;
      visibility_level: "redacted" | "shared";
      created_at: string;
      unlocked_at: string | null;
      unlocked_by: string | null;
      unlock_reason: string | null;
      candidate?: { id: string; first_name: string; last_name: string };
      company?: { id: string; name: string };
    }>
  >;
  approveUnlock: (
    visibilityId: string,
    reason: string
  ) => Promise<{ id: string }>;
  requestUnlock: (
    candidateId: string,
    companyId: string
  ) => Promise<{ id: string }>;
}
