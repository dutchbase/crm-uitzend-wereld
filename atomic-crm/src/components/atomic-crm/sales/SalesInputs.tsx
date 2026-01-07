import { useState, useEffect } from "react";
import { email, required, useGetIdentity, useGetList, useRecordContext } from "ra-core";
import { useFormContext, useWatch } from "react-hook-form";
import { BooleanInput } from "@/components/admin/boolean-input";
import { TextInput } from "@/components/admin/text-input";
import { SelectInput } from "@/components/admin/select-input";

import type { Sale } from "../types";

// Role choices for the dropdown
const ROLE_CHOICES = [
  { id: "admin", name: "Admin" },
  { id: "internal_recruiter", name: "Internal Recruiter" },
  { id: "call_agent", name: "Call Agent" },
  { id: "agency_user", name: "Agency User" },
  { id: "read_only", name: "Read Only" },
];

export function SalesInputs() {
  const { identity } = useGetIdentity();
  const record = useRecordContext<Sale>();
  // Fix: In React Admin, create forms can have an empty record object {}
  // Use record?.id to properly detect edit vs create mode
  const isEditing = record?.id != null;

  // Watch the role field for conditional logic
  const form = useFormContext();
  const selectedRole = useWatch({ name: "role", control: form?.control });

  // Fetch companies for the company dropdown (uses public.companies table)
  const { data: companies, isPending: companiesLoading } = useGetList("companies", {
    pagination: { page: 1, perPage: 100 },
    sort: { field: "name", order: "ASC" },
  });

  // Convert companies to choices format
  const companyChoices = companies?.map(company => ({
    id: company.id,
    name: company.name,
  })) || [];

  // Set default role when creating a new user
  useEffect(() => {
    if (!isEditing && form && !form.getValues("role")) {
      form.setValue("role", "internal_recruiter");
    }
  }, [isEditing, form]);

  return (
    <div className="space-y-4 w-full">
      <TextInput source="first_name" validate={required()} helperText={false} />
      <TextInput source="last_name" validate={required()} helperText={false} />
      <TextInput
        source="email"
        validate={[required(), email()]}
        helperText={false}
      />
      
      {/* Role Selection - only for new users */}
      {!isEditing && (
        <SelectInput
          source="role"
          label="Role"
          choices={ROLE_CHOICES}
          validate={required()}
          helperText={false}
          defaultValue="internal_recruiter"
        />
      )}
      
      {/* Company Selection - always shown on create (optional), required for agency_user */}
      {!isEditing && (
        <SelectInput
          source="company_id"
          label="Company"
          choices={companyChoices}
          validate={selectedRole === "agency_user" ? required() : undefined}
          helperText={selectedRole === "agency_user" 
            ? "Required for agency users - select the company this user belongs to"
            : "Optional - select the company this user works for"}
          disabled={companiesLoading}
        />
      )}
      
      {/* Legacy administrator field - only shown when editing (for backward compatibility) */}
      {isEditing && (
        <BooleanInput
          source="administrator"
          readOnly={record?.id === identity?.id}
          helperText={false}
        />
      )}
      <BooleanInput
        source="disabled"
        readOnly={record?.id === identity?.id}
        helperText={false}
      />
    </div>
  );
}
