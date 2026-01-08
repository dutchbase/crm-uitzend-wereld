import { formatDistance } from "date-fns";
import { MapPin, Calendar, Users, Building, Copy } from "lucide-react";
import {
  useGetIdentity,
  useListContext,
  RecordContextProvider,
  useCreate,
  useNotify,
  useRedirect,
} from "ra-core";
import { useNavigate } from "react-router-dom";
import { CreateButton } from "@/components/admin/create-button";
import { EditButton } from "@/components/admin/edit-button";
import { DeleteButton } from "@/components/admin/delete-button";
import { List } from "@/components/admin/list";
import { ListPagination } from "@/components/admin/list-pagination";
import { SortButton } from "@/components/admin/sort-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

import type { Vacancy } from "../types/vacancies";
import { VACANCY_STATUS_CONFIG } from "../types/vacancies";
import { TopToolbar } from "../layout/TopToolbar";
import { type UserRole } from "../providers/commons/canAccess";

interface IdentityWithRole {
  id: string;
  fullName: string;
  role?: UserRole;
  company_id?: string | null;
}

const VacancyList = () => {
  const { identity } = useGetIdentity();

  if (!identity) return null;

  const typedIdentity = identity as IdentityWithRole;
  const userRole = typedIdentity.role || "read_only";
  const canCreate = ["admin", "internal_recruiter", "agency_user"].includes(userRole);

  return (
    <List
      title={false}
      actions={<VacancyListActions canCreate={canCreate} />}
      perPage={25}
      sort={{ field: "created_at", order: "DESC" }}
      pagination={<ListPagination rowsPerPageOptions={[10, 25, 50, 100]} />}
    >
      <VacancyListLayout />
    </List>
  );
};

const VacancyListLayout = () => {
  const { data, isPending, filterValues } = useListContext<Vacancy>();
  const hasFilters = filterValues && Object.keys(filterValues).length > 0;

  if (isPending) return null;
  if (!data?.length && !hasFilters) return <VacancyEmpty />;

  return (
    <div className="w-full">
      <Card className="py-0">
        <VacancyListContent />
      </Card>
    </div>
  );
};

const VacancyListActions = ({ canCreate }: { canCreate: boolean }) => (
  <TopToolbar>
    <SortButton fields={["title", "created_at", "status", "start_date"]} />
    {canCreate && <CreateButton label="New Vacancy" />}
  </TopToolbar>
);

function VacancyListContent() {
  const { data: vacancies, isPending, error } = useListContext<Vacancy>();

  if (isPending) {
    return <div className="p-4 text-muted-foreground">Loading vacancies...</div>;
  }

  if (error) {
    return (
      <div className="p-4 text-destructive">
        Error loading vacancies: {error.message}
      </div>
    );
  }

  if (!vacancies?.length) {
    return <div className="p-4 text-muted-foreground">No vacancies found.</div>;
  }

  const now = Date.now();

  return (
    <div className="divide-y">
      {vacancies.map((vacancy) => (
        <RecordContextProvider key={vacancy.id} value={vacancy}>
          <VacancyRow vacancy={vacancy} now={now} />
        </RecordContextProvider>
      ))}
    </div>
  );
}

function VacancyRow({ vacancy, now }: { vacancy: Vacancy; now: number }) {
  const { identity } = useGetIdentity();
  const [create, { isPending: isDuplicating }] = useCreate();
  const notify = useNotify();
  const redirect = useRedirect();
  const navigate = useNavigate();

  const typedIdentity = identity as IdentityWithRole | undefined;
  const userRole = typedIdentity?.role || "read_only";
  const userCompanyId = typedIdentity?.company_id;

  // Agency users can only edit/delete their own vacancies
  const isOwnVacancy = userCompanyId === vacancy.company_id;
  const canEdit =
    userRole === "admin" ||
    userRole === "internal_recruiter" ||
    (userRole === "agency_user" && isOwnVacancy);

  const statusConfig = VACANCY_STATUS_CONFIG[vacancy.status];

  const handleDuplicate = async (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();

    try {
      // Prepare duplicate data - exclude metadata fields
      const {
        id,
        created_at,
        updated_at,
        closed_at,
        ...duplicateData
      } = vacancy;

      // Modify title to indicate it's a copy and reset status
      const duplicatePayload = {
        ...duplicateData,
        title: `${vacancy.title} (Copy)`,
        status: "open" as const, // Reset status to open for new duplicate
      };

      const response = await create("vacancies", { data: duplicatePayload });

      if (response?.data?.id) {
        notify("Vacancy duplicated successfully", { type: "success" });
        redirect("edit", "vacancies", response.data.id);
      }
    } catch (error) {
      notify("Failed to duplicate vacancy", { type: "error" });
      console.error("Duplicate error:", error);
    }
  };

  return (
    <div
      onClick={() => navigate(`/vacancies/${vacancy.id}/show`)}
      className="flex items-center justify-between p-4 hover:bg-muted/50 transition-colors cursor-pointer"
    >
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <span className="font-medium">{vacancy.title}</span>
          <Badge
            variant="outline"
            style={{ borderColor: statusConfig.color, color: statusConfig.color }}
          >
            {statusConfig.label}
          </Badge>
        </div>

        <div className="flex items-center gap-4 text-sm text-muted-foreground">
          {(vacancy.location_country || vacancy.location_region) && (
            <span className="flex items-center gap-1">
              <MapPin className="h-3 w-3" />
              {[vacancy.location_city, vacancy.location_region, vacancy.location_country]
                .filter(Boolean)
                .join(", ")}
              {vacancy.is_remote && " (Remote)"}
            </span>
          )}
          {vacancy.required_count > 1 && (
            <span className="flex items-center gap-1">
              <Users className="h-3 w-3" />
              {vacancy.required_count} positions
            </span>
          )}
          {vacancy.start_date && (
            <span className="flex items-center gap-1">
              <Calendar className="h-3 w-3" />
              Start: {new Date(vacancy.start_date).toLocaleDateString()}
            </span>
          )}
        </div>

        {(vacancy.min_rate || vacancy.max_rate) && (
          <div className="text-sm text-muted-foreground mt-1">
            Rate: €{vacancy.min_rate || "?"} - €{vacancy.max_rate || "?"}/hr
          </div>
        )}
      </div>

      <div className="flex items-center gap-2">
        <div className="text-right text-sm text-muted-foreground mr-2">
          {formatDistance(new Date(vacancy.created_at), now, { addSuffix: true })}
        </div>
        {canEdit && (
          <div
            className="flex items-center gap-1"
            onClick={(e) => e.stopPropagation()}
          >
            <Button
              size="sm"
              variant="ghost"
              onClick={handleDuplicate}
              disabled={isDuplicating}
              title="Duplicate vacancy"
            >
              <Copy className="h-4 w-4" />
            </Button>
            <EditButton />
            <DeleteButton size="sm" variant="ghost" />
          </div>
        )}
      </div>
    </div>
  );
}

function VacancyEmpty() {
  return (
    <Card className="w-full max-w-md mx-auto mt-8 p-6 text-center">
      <Building className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
      <h3 className="text-lg font-medium mb-2">No vacancies yet</h3>
      <p className="text-muted-foreground">
        Create a vacancy to start matching candidates.
      </p>
    </Card>
  );
}

export default VacancyList;
