import { useNotify, useRedirect, useGetIdentity } from "ra-core";
import { Create } from "@/components/admin/create";
import { SimpleForm } from "@/components/admin/simple-form";

import { VacancyInputs } from "./VacancyInputs";
import { type UserRole } from "../providers/commons/canAccess";

interface IdentityWithRole {
  id: string;
  fullName: string;
  role?: UserRole;
  company_id?: string | null;
}

const VacancyCreate = () => {
  const notify = useNotify();
  const redirect = useRedirect();
  const { identity } = useGetIdentity();

  const typedIdentity = identity as IdentityWithRole | undefined;
  const userCompanyId = typedIdentity?.company_id;
  const userRole = typedIdentity?.role || "read_only";
  const isInternalUser = ["admin", "internal_recruiter"].includes(userRole);

  const onSuccess = (data: { id: string }) => {
    notify("Vacancy created successfully", { type: "success" });
    redirect("show", "vacancies", data.id);
  };

  const onError = (error: Error) => {
    console.error("Vacancy creation error:", error);

    // Extract user-friendly error message
    let errorMessage = "Failed to create vacancy. ";

    const errorMessageLower = error.message?.toLowerCase() || "";
    if (
      errorMessageLower.includes("company_id") ||
      errorMessageLower.includes("company")
    ) {
      errorMessage += "Please select a company.";
    } else if (
      errorMessageLower.includes("permission") ||
      errorMessageLower.includes("policy") ||
      errorMessageLower.includes("row-level security") ||
      errorMessageLower.includes("rls")
    ) {
      errorMessage +=
        "You don't have permission to create vacancies for this company.";
    } else if (
      errorMessageLower.includes("required") ||
      errorMessageLower.includes("not null")
    ) {
      errorMessage += "Please fill in all required fields.";
    } else {
      errorMessage += error.message || "Please try again.";
    }

    notify(errorMessage, { type: "error" });
  };

  // Transform to add company_id for agency users
  const transform = (data: Record<string, unknown>) => {
    // If agency user, auto-set company_id
    if (userCompanyId && !data.company_id) {
      return { ...data, company_id: userCompanyId };
    }

    // Validate that company_id is set for internal users
    if (isInternalUser && !data.company_id) {
      console.warn(
        "Internal user creating vacancy without company_id - form validation should catch this",
      );
      // Don't throw here - let the form validation handle it
    }

    return data;
  };

  return (
    <Create
      mutationOptions={{ onSuccess, onError }}
      transform={transform}
      title="Create New Vacancy"
    >
      <SimpleForm>
        <VacancyInputs />
      </SimpleForm>
    </Create>
  );
};

export default VacancyCreate;
