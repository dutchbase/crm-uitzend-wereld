import jsonExport from "jsonexport/dist";
import {
  downloadCSV,
  useGetIdentity,
  useListContext,
  type Exporter,
} from "ra-core";
import { CreateButton } from "@/components/admin/create-button";
import { ExportButton } from "@/components/admin/export-button";
import { List } from "@/components/admin/list";
import { ListPagination } from "@/components/admin/list-pagination";
import { SortButton } from "@/components/admin/sort-button";
import { Card } from "@/components/ui/card";

import type { CandidateFull } from "../types/candidates";
import { CandidateEmpty } from "./CandidateEmpty";
import { CandidateListContent } from "./CandidateListContent";
import { CandidateListFilter } from "./CandidateListFilter";
import { TopToolbar } from "../layout/TopToolbar";
import { canEnrichCandidates, type UserRole } from "../providers/commons/canAccess";

interface IdentityWithRole {
  id: string;
  fullName: string;
  role?: UserRole;
}

const CandidateList = () => {
  const { identity } = useGetIdentity();

  if (!identity) return null;

  const typedIdentity = identity as IdentityWithRole;
  const userRole = typedIdentity.role || "read_only";

  return (
    <List
      title={false}
      actions={<CandidateListActions userRole={userRole} />}
      perPage={25}
      sort={{ field: "created_at", order: "DESC" }}
      exporter={exporter}
      pagination={<ListPagination rowsPerPageOptions={[10, 25, 50, 100]} />}
    >
      <CandidateListLayout />
    </List>
  );
};

const CandidateListLayout = () => {
  const { data, isPending, filterValues } = useListContext<CandidateFull>();
  const hasFilters = filterValues && Object.keys(filterValues).length > 0;

  if (isPending) return null;
  if (!data?.length && !hasFilters) return <CandidateEmpty />;

  return (
    <div className="flex flex-row gap-8">
      <CandidateListFilter />
      <div className="w-full flex flex-col gap-4">
        <Card className="py-0">
          <CandidateListContent />
        </Card>
      </div>
    </div>
  );
};

const CandidateListActions = ({ userRole }: { userRole: UserRole }) => {
  const canCreate = canEnrichCandidates(userRole);

  return (
    <TopToolbar>
      <SortButton
        fields={["first_name", "last_name", "created_at", "availability"]}
      />
      <ExportButton exporter={exporter} />
      {canCreate && <CreateButton label="Add Candidate" />}
    </TopToolbar>
  );
};

const exporter: Exporter<CandidateFull> = async (records) => {
  const candidates = records.map((candidate) => ({
    first_name: candidate.first_name,
    last_name: candidate.last_name,
    email: candidate.email || "",
    phone: candidate.phone || "",
    location_country: candidate.location_country || "",
    location_region: candidate.location_region || "",
    location_city: candidate.location_city || "",
    availability: candidate.availability,
    rate_indication: candidate.rate_indication || "",
    branches: candidate.branches?.join("; ") || "",
    professions: candidate.professions?.join("; ") || "",
    current_status: candidate.current_status || "",
    source: candidate.source || "",
    created_at: candidate.created_at,
    is_redacted: candidate.is_redacted ? "Yes" : "No",
  }));

  return jsonExport(candidates, {}, (_err: unknown, csv: string) => {
    downloadCSV(csv, "candidates");
  });
};

export default CandidateList;
