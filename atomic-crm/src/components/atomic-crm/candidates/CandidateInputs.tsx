import * as React from "react";
import { useInput, required, useGetList } from "ra-core";
import { useFormContext } from "react-hook-form";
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

import {
  AVAILABILITY_LABELS,
  type CandidateAvailability,
  type Branch,
  type Profession,
} from "../types/candidates";

export function CandidateInputs() {
  return (
    <div className="space-y-6">
      {/* Basic Information */}
      <div>
        <h3 className="text-lg font-medium mb-4">Basic Information</h3>
        <div className="grid gap-4 md:grid-cols-2">
          <TextInput
            source="first_name"
            label="First Name"
            validate={required()}
          />
          <TextInput
            source="last_name"
            label="Last Name"
            validate={required()}
          />
          <TextInput source="email" label="Email" type="email" />
          <TextInput source="phone" label="Phone" />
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
      </div>

      <Separator />

      {/* Professional */}
      <div>
        <h3 className="text-lg font-medium mb-4">Professional Details</h3>
        <div className="grid gap-4 md:grid-cols-2">
          <TextInput source="linkedin_url" label="LinkedIn URL" />
          <TextInput source="cv_url" label="CV URL" />
          <AvailabilitySelect />
          <TextInput
            source="rate_indication"
            label="Hourly Rate (€)"
            type="number"
          />
        </div>
      </div>

      <Separator />

      {/* Classification */}
      <div>
        <h3 className="text-lg font-medium mb-4">Classification</h3>
        <div className="space-y-6">
          <BranchMultiSelect />
          <ProfessionMultiSelect />
        </div>
      </div>

      <Separator />

      {/* Metadata */}
      <div>
        <h3 className="text-lg font-medium mb-4">Additional Info</h3>
        <div className="grid gap-4">
          <TextInput source="source" label="Source" />
          <TextAreaInput source="notes" label="Internal Notes" />
        </div>
      </div>
    </div>
  );
}

// Simple text input using ra-core useInput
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

function AvailabilitySelect() {
  const { field } = useInput({ source: "availability" });

  return (
    <div className="space-y-2">
      <Label>Availability</Label>
      <Select
        value={field.value || "unknown"}
        onValueChange={(value) => field.onChange(value)}
      >
        <SelectTrigger>
          <SelectValue placeholder="Select availability" />
        </SelectTrigger>
        <SelectContent>
          {(
            Object.entries(AVAILABILITY_LABELS) as [CandidateAvailability, string][]
          ).map(([value, label]) => (
            <SelectItem key={value} value={value}>
              {label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

function BranchMultiSelect() {
  const { field } = useInput({ source: "branch_ids" });
  const branchesField = useInput({ source: "branches" });
  const { data: branches } = useGetList<Branch>("branches", {
    filter: { is_active: true },
    pagination: { page: 1, perPage: 100 },
    sort: { field: "name", order: "ASC" },
  });

  // Initialize branch_ids from branches array (names) if not already set
  React.useEffect(() => {
    if (
      !field.value &&
      branchesField.value &&
      Array.isArray(branchesField.value) &&
      branches &&
      branches.length > 0
    ) {
      // Convert branch names to IDs
      const branchNames = branchesField.value as string[];
      const branchIds = branchNames
        .map((name) => branches.find((b) => b.name === name)?.id)
        .filter((id): id is string => Boolean(id));
      if (branchIds.length > 0) {
        field.onChange(branchIds);
      }
    }
  }, [branchesField.value, branches, field]);

  // Get current branch IDs from the field value (array of UUIDs)
  const selectedBranchIds = Array.isArray(field.value) ? field.value : [];
  const form = useFormContext();

  // Log when field value changes
  React.useEffect(() => {
    console.log("BranchMultiSelect - field.value changed:", field.value);
  }, [field.value]);

  const handleToggle = (branchId: string, checked: boolean) => {
    const currentIds = selectedBranchIds;
    const newIds = checked
      ? [...currentIds, branchId]
      : currentIds.filter((id) => id !== branchId);
    
    console.log("BranchMultiSelect - handleToggle:", {
      branchId,
      checked,
      currentIds,
      newIds,
    });
    
    // Use setValue with shouldDirty: true to ensure field is marked as dirty
    form.setValue("branch_ids", newIds, { shouldDirty: true });
  };

  return (
    <div className="space-y-2">
      <Label>Branches</Label>
      <div className="border rounded-md p-3 max-h-48 overflow-y-auto grid grid-cols-2 gap-2">
        {branches && branches.length > 0 ? (
          branches.map((branch) => (
            <div key={branch.id} className="flex items-center space-x-2">
              <Checkbox
                id={`branch-${branch.id}`}
                checked={selectedBranchIds.includes(branch.id)}
                onCheckedChange={(checked) =>
                  handleToggle(branch.id, checked === true)
                }
              />
              <Label
                htmlFor={`branch-${branch.id}`}
                className="text-sm font-normal cursor-pointer"
              >
                {branch.name}
              </Label>
            </div>
          ))
        ) : (
          <p className="text-sm text-muted-foreground col-span-2">
            No branches available
          </p>
        )}
      </div>
    </div>
  );
}

function ProfessionMultiSelect() {
  const { field } = useInput({ source: "profession_ids" });
  const professionsField = useInput({ source: "professions" });
  const branchIdsField = useInput({ source: "branch_ids" });
  const { data: professions } = useGetList<Profession>("professions", {
    filter: { is_active: true },
    pagination: { page: 1, perPage: 100 },
    sort: { field: "name", order: "ASC" },
  });

  // Get selected branch IDs to filter professions
  const selectedBranchIds = Array.isArray(branchIdsField.value)
    ? branchIdsField.value
    : [];

  // Filter professions based on selected branches
  const filteredProfessions = React.useMemo(() => {
    if (!professions) return [];
    if (selectedBranchIds.length === 0) {
      // Show all professions if no branches selected
      return professions;
    }
    // Only show professions that belong to selected branches
    return professions.filter(
      (profession) =>
        profession.branch_id && selectedBranchIds.includes(profession.branch_id)
    );
  }, [professions, selectedBranchIds]);

  // Initialize profession_ids from professions array (names) if not already set
  React.useEffect(() => {
    if (
      !field.value &&
      professionsField.value &&
      Array.isArray(professionsField.value) &&
      professions &&
      professions.length > 0
    ) {
      // Convert profession names to IDs
      const professionNames = professionsField.value as string[];
      const professionIds = professionNames
        .map((name) => professions.find((p) => p.name === name)?.id)
        .filter((id): id is string => Boolean(id));
      if (professionIds.length > 0) {
        field.onChange(professionIds);
      }
    }
  }, [professionsField.value, professions, field]);

  // Clean up selected professions when their branch is deselected
  React.useEffect(() => {
    if (selectedBranchIds.length > 0 && field.value && Array.isArray(field.value)) {
      const selectedProfessionIds = field.value as string[];
      // Find professions that are selected but their branch is no longer selected
      const invalidProfessionIds = selectedProfessionIds.filter((professionId) => {
        const profession = professions?.find((p) => p.id === professionId);
        return (
          profession &&
          profession.branch_id &&
          !selectedBranchIds.includes(profession.branch_id)
        );
      });

      // Remove invalid professions from selection
      if (invalidProfessionIds.length > 0) {
        const validProfessionIds = selectedProfessionIds.filter(
          (id) => !invalidProfessionIds.includes(id)
        );
        field.onChange(validProfessionIds);
      }
    }
  }, [selectedBranchIds, professions, field]);

  // Get current profession IDs from the field value (array of UUIDs)
  const selectedProfessionIds = Array.isArray(field.value) ? field.value : [];
  const form = useFormContext();

  // Log when field value changes
  React.useEffect(() => {
    console.log("ProfessionMultiSelect - field.value changed:", field.value);
  }, [field.value]);

  const handleToggle = (professionId: string, checked: boolean) => {
    const currentIds = selectedProfessionIds;
    const newIds = checked
      ? [...currentIds, professionId]
      : currentIds.filter((id) => id !== professionId);
    
    console.log("ProfessionMultiSelect - handleToggle:", {
      professionId,
      checked,
      currentIds,
      newIds,
    });
    
    // Use setValue with shouldDirty: true to ensure field is marked as dirty
    form.setValue("profession_ids", newIds, { shouldDirty: true });
  };

  return (
    <div className="space-y-2">
      <Label>Professions</Label>
      <div className="border rounded-md p-3 max-h-48 overflow-y-auto grid grid-cols-2 gap-2">
        {filteredProfessions.length > 0 ? (
          filteredProfessions.map((profession) => (
            <div key={profession.id} className="flex items-center space-x-2">
              <Checkbox
                id={`profession-${profession.id}`}
                checked={selectedProfessionIds.includes(profession.id)}
                onCheckedChange={(checked) =>
                  handleToggle(profession.id, checked === true)
                }
              />
              <Label
                htmlFor={`profession-${profession.id}`}
                className="text-sm font-normal cursor-pointer"
              >
                {profession.name}
              </Label>
            </div>
          ))
        ) : selectedBranchIds.length > 0 ? (
          <p className="text-sm text-muted-foreground col-span-2">
            No professions available for selected branches
          </p>
        ) : (
          <p className="text-sm text-muted-foreground col-span-2">
            Select branches to see available professions
          </p>
        )}
      </div>
    </div>
  );
}
