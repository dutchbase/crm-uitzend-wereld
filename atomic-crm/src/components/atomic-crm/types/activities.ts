import type { Identifier, RaRecord } from "ra-core";

// CRM activity type enum matching database
export type CrmActivityType =
  | "call"
  | "email"
  | "note"
  | "status_change"
  | "meeting"
  | "task"
  | "unlock_request"
  | "unlock_granted";

// Entity type enum for polymorphic activities
export type EntityType = "candidate" | "vacancy" | "deal" | "company";

// CRM activity record
export interface CrmActivity extends RaRecord {
  id: string;
  entity_type: EntityType;
  entity_id: string;
  activity_type: CrmActivityType;
  summary: string;
  description: string | null;
  metadata: Record<string, unknown>;
  created_by: string | null;
  assigned_to: string | null;
  created_at: string;
  due_date: string | null;
  completed_at: string | null;
}

// Activity filter parameters
export interface CrmActivityFilters {
  entity_type?: EntityType;
  entity_id?: Identifier;
  activity_type?: CrmActivityType;
  created_by?: Identifier;
}

// Activity type display configuration
export const ACTIVITY_TYPE_CONFIG: Record<
  CrmActivityType,
  { label: string; icon: string; color: string }
> = {
  call: { label: "Call", icon: "phone", color: "#3b82f6" },
  email: { label: "Email", icon: "mail", color: "#8b5cf6" },
  note: { label: "Note", icon: "file-text", color: "#6b7280" },
  status_change: { label: "Status Change", icon: "refresh-cw", color: "#f59e0b" },
  meeting: { label: "Meeting", icon: "users", color: "#22c55e" },
  task: { label: "Task", icon: "check-square", color: "#06b6d4" },
  unlock_request: { label: "Unlock Request", icon: "unlock", color: "#ec4899" },
  unlock_granted: { label: "Unlock Granted", icon: "check-circle", color: "#10b981" },
};
