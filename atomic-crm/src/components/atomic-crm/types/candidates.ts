import type { Identifier, RaRecord } from "ra-core";

// Candidate availability enum matching database
export type CandidateAvailability =
  | "immediately"
  | "within_1_month"
  | "within_3_months"
  | "not_available"
  | "unknown";

// Visibility level for candidate sharing
export type VisibilityLevel = "redacted" | "shared";

// Base candidate type (database columns)
export interface Candidate extends RaRecord {
  id: string;
  first_name: string;
  last_name: string;
  email: string | null;
  phone: string | null;
  location_country: string | null;
  location_region: string | null;
  location_city: string | null;
  linkedin_url: string | null;
  cv_url: string | null;
  availability: CandidateAvailability;
  rate_indication: number | null;
  source: string | null;
  notes: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

// Extended candidate with related data (from candidates_full view)
export interface CandidateFull extends Candidate {
  branches: string[] | null;
  professions: string[] | null;
  tags: string[] | null;
  current_status: string | null;
  // Added by frontend for redaction handling
  is_redacted?: boolean;
}

// Candidate visibility record
export interface CandidateVisibility extends RaRecord {
  id: string;
  candidate_id: string;
  company_id: string;
  visibility_level: VisibilityLevel;
  unlocked_at: string | null;
  unlocked_by: string | null;
  unlock_reason: string | null;
  created_at: string;
  updated_at: string;
}

// Candidate status history entry
export interface CandidateStatusHistory extends RaRecord {
  id: string;
  candidate_id: string;
  status_id: string;
  changed_by: string | null;
  notes: string | null;
  created_at: string;
}

// Branch (industry sector)
export interface Branch extends RaRecord {
  id: string;
  name: string;
  description: string | null;
  parent_id: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

// Profession (job role)
export interface Profession extends RaRecord {
  id: string;
  name: string;
  description: string | null;
  branch_id: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

// Candidate status (status taxonomy)
export interface CandidateStatus extends RaRecord {
  id: string;
  name: string;
  description: string | null;
  color: string | null;
  sort_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

// Candidate filter parameters
export interface CandidateFilters {
  q?: string; // Full-text search
  branch_id?: Identifier;
  profession_id?: Identifier;
  status_id?: Identifier;
  availability?: CandidateAvailability;
  location_country?: string;
  location_region?: string;
  is_active?: boolean;
}

// Availability display labels
export const AVAILABILITY_LABELS: Record<CandidateAvailability, string> = {
  immediately: "Immediately",
  within_1_month: "Within 1 month",
  within_3_months: "Within 3 months",
  not_available: "Not available",
  unknown: "Unknown",
};
