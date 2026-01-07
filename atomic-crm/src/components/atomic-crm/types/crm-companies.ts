import type { RaRecord } from "ra-core";

// Company type enum matching database
export type CompanyType = "agency" | "partner" | "internal";

// CRM company (recruitment agency)
export interface CrmCompany extends RaRecord {
  id: string;
  name: string;
  company_type: CompanyType;
  allowed_branches: string[];
  allowed_professions: string[];
  contact_email: string | null;
  contact_phone: string | null;
  website: string | null;
  notes: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

// Company type display labels
export const COMPANY_TYPE_LABELS: Record<CompanyType, string> = {
  agency: "Recruitment Agency",
  partner: "Partner",
  internal: "Internal",
};
