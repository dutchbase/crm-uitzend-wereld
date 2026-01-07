import { useInput, required, useGetList, useGetIdentity } from "ra-core";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";

import type { Branch, Profession } from "../types/candidates";
import type { CrmCompany } from "../types/crm-companies";
import { VACANCY_STATUS_CONFIG, type VacancyStatus } from "../types/vacancies";
import { type UserRole } from "../providers/commons/canAccess";

interface IdentityWithRole {
  id: string;
  fullName: string;
  role?: UserRole;
  company_id?: string | null;
}

export function VacancyInputs() {
  const { identity } = useGetIdentity();
  const typedIdentity = identity as IdentityWithRole | undefined;
  const userRole = typedIdentity?.role || "read_only";
  const isInternalUser = ["admin", "internal_recruiter"].includes(userRole);

  return (
    <div className="space-y-6">
      {/* Basic Information */}
      <div>
        <h3 className="text-lg font-medium mb-4">Basic Information</h3>
        <div className="grid gap-4 md:grid-cols-2">
          <TextInput source="title" label="Job Title" validate={required()} />
          <StatusSelect />
          {isInternalUser && <CompanySelect />}
        </div>
        <div className="mt-4">
          <TextAreaInput source="description" label="Description" />
        </div>
      </div>

      <Separator />

      {/* Classification */}
      <div>
        <h3 className="text-lg font-medium mb-4">Classification</h3>
        <div className="grid gap-4 md:grid-cols-2">
          <BranchSelect />
          <ProfessionSelect />
        </div>
      </div>

      <Separator />

      {/* Location */}
      <div>
        <h3 className="text-lg font-medium mb-4">Location</h3>
        <div className="grid gap-4 md:grid-cols-3">
          <TextInput source="location_country" label="Country" />
          <TextInput source="location_region" label="Region" />
          <TextInput source="location_city" label="City" />
        </div>
        <div className="mt-4">
          <RemoteCheckbox />
        </div>
      </div>

      <Separator />

      {/* Requirements */}
      <div>
        <h3 className="text-lg font-medium mb-4">Requirements</h3>
        <div className="grid gap-4 md:grid-cols-3">
          <TextInput
            source="required_count"
            label="Number of Positions"
            type="number"
          />
          <TextInput source="min_rate" label="Min Rate (€/hr)" type="number" />
          <TextInput source="max_rate" label="Max Rate (€/hr)" type="number" />
        </div>
      </div>

      <Separator />

      {/* Dates */}
      <div>
        <h3 className="text-lg font-medium mb-4">Timeline</h3>
        <div className="grid gap-4 md:grid-cols-3">
          <TextInput source="start_date" label="Start Date" type="date" />
          <TextInput source="end_date" label="End Date" type="date" />
          <TextInput
            source="application_deadline"
            label="Application Deadline"
            type="date"
          />
        </div>
      </div>
    </div>
  );
}

function TextInput({
  source,
  label,
  type = "text",
  validate,
}: {
  source: string;
  label: string;
  type?: string;
  validate?: unknown;
}) {
  const {
    field,
    fieldState: { error },
  } = useInput({ source, validate });

  return (
    <div className="space-y-2">
      <Label htmlFor={source}>{label}</Label>
      <Input
        id={source}
        type={type}
        {...field}
        value={field.value ?? ""}
        className={error ? "border-destructive" : ""}
      />
      {error && (
        <p className="text-sm text-destructive">{error.message || "Required"}</p>
      )}
    </div>
  );
}

function TextAreaInput({
  source,
  label,
  validate,
}: {
  source: string;
  label: string;
  validate?: unknown;
}) {
  const {
    field,
    fieldState: { error },
  } = useInput({ source, validate });

  return (
    <div className="space-y-2">
      <Label htmlFor={source}>{label}</Label>
      <Textarea
        id={source}
        {...field}
        value={field.value ?? ""}
        className={error ? "border-destructive" : ""}
        rows={4}
      />
      {error && (
        <p className="text-sm text-destructive">{error.message || "Required"}</p>
      )}
    </div>
  );
}

function StatusSelect() {
  const { field } = useInput({ source: "status" });

  return (
    <div className="space-y-2">
      <Label>Status</Label>
      <Select
        value={field.value || "open"}
        onValueChange={(value) => field.onChange(value)}
      >
        <SelectTrigger>
          <SelectValue placeholder="Select status" />
        </SelectTrigger>
        <SelectContent>
          {(Object.entries(VACANCY_STATUS_CONFIG) as [VacancyStatus, { label: string }][]).map(
            ([value, config]) => (
              <SelectItem key={value} value={value}>
                {config.label}
              </SelectItem>
            ),
          )}
        </SelectContent>
      </Select>
    </div>
  );
}

function CompanySelect() {
  const { field } = useInput({ source: "company_id", validate: required() });
  const { data: companies } = useGetList<CrmCompany>("crm_companies", {
    filter: { is_active: true },
    pagination: { page: 1, perPage: 100 },
    sort: { field: "name", order: "ASC" },
  });

  return (
    <div className="space-y-2">
      <Label>Company</Label>
      <Select
        value={field.value || ""}
        onValueChange={(value) => field.onChange(value)}
      >
        <SelectTrigger>
          <SelectValue placeholder="Select company" />
        </SelectTrigger>
        <SelectContent>
          {companies && companies.length > 0 ? (
            companies.map((company) => (
              <SelectItem key={company.id} value={company.id}>
                {company.name}
              </SelectItem>
            ))
          ) : (
            <SelectItem value="loading" disabled>
              No companies available
            </SelectItem>
          )}
        </SelectContent>
      </Select>
    </div>
  );
}

function BranchSelect() {
  const { field } = useInput({ source: "branch_id" });
  const { data: branches } = useGetList<Branch>("branches", {
    filter: { is_active: true },
    pagination: { page: 1, perPage: 100 },
    sort: { field: "name", order: "ASC" },
  });

  return (
    <div className="space-y-2">
      <Label>Branch</Label>
      <Select
        value={field.value || ""}
        onValueChange={(value) => field.onChange(value || null)}
      >
        <SelectTrigger>
          <SelectValue placeholder="Select branch" />
        </SelectTrigger>
        <SelectContent>
          {branches?.map((branch) => (
            <SelectItem key={branch.id} value={branch.id}>
              {branch.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

function ProfessionSelect() {
  const { field } = useInput({ source: "profession_id" });
  const { data: professions } = useGetList<Profession>("professions", {
    filter: { is_active: true },
    pagination: { page: 1, perPage: 100 },
    sort: { field: "name", order: "ASC" },
  });

  return (
    <div className="space-y-2">
      <Label>Profession</Label>
      <Select
        value={field.value || ""}
        onValueChange={(value) => field.onChange(value || null)}
      >
        <SelectTrigger>
          <SelectValue placeholder="Select profession" />
        </SelectTrigger>
        <SelectContent>
          {professions?.map((profession) => (
            <SelectItem key={profession.id} value={profession.id}>
              {profession.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

function RemoteCheckbox() {
  const { field } = useInput({ source: "is_remote" });

  return (
    <div className="flex items-center space-x-2">
      <Checkbox
        id="is_remote"
        checked={field.value || false}
        onCheckedChange={(checked) => field.onChange(checked)}
      />
      <Label htmlFor="is_remote">Remote work allowed</Label>
    </div>
  );
}
