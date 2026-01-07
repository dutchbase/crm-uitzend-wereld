import type { Identifier, RaRecord } from "ra-core";

// Vacancy status enum matching database
export type VacancyStatus = "open" | "paused" | "closed" | "cancelled";

// Base vacancy type (database columns)
export interface Vacancy extends RaRecord {
  id: string;
  company_id: string;
  title: string;
  description: string | null;
  branch_id: string | null;
  profession_id: string | null;
  location_country: string | null;
  location_region: string | null;
  location_city: string | null;
  is_remote: boolean;
  required_count: number;
  min_rate: number | null;
  max_rate: number | null;
  start_date: string | null;
  end_date: string | null;
  application_deadline: string | null;
  status: VacancyStatus;
  created_at: string;
  updated_at: string;
  closed_at: string | null;
}

// Vacancy with related data for display
export interface VacancyFull extends Vacancy {
  company_name?: string;
  branch_name?: string;
  profession_name?: string;
}

// Vacancy filter parameters
export interface VacancyFilters {
  q?: string;
  company_id?: Identifier;
  branch_id?: Identifier;
  profession_id?: Identifier;
  status?: VacancyStatus;
  location_country?: string;
  is_remote?: boolean;
}

// Status display labels and colors
export const VACANCY_STATUS_CONFIG: Record<
  VacancyStatus,
  { label: string; color: string }
> = {
  open: { label: "Open", color: "#22c55e" },
  paused: { label: "Paused", color: "#f59e0b" },
  closed: { label: "Closed", color: "#6b7280" },
  cancelled: { label: "Cancelled", color: "#ef4444" },
};
