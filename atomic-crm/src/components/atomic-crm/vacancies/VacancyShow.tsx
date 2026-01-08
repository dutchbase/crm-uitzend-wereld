import { formatDistance } from "date-fns";
import {
  MapPin,
  Calendar,
  Users,
  Euro,
  Edit,
  Building,
} from "lucide-react";
import { ShowBase, useShowContext, useGetIdentity, useGetOne } from "ra-core";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

import type { Vacancy } from "../types/vacancies";
import { VACANCY_STATUS_CONFIG } from "../types/vacancies";
import { type UserRole } from "../providers/commons/canAccess";
import { CrmActivityTimeline } from "../crm-activities";
import type { CrmCompany } from "../types/crm-companies";

interface IdentityWithRole {
  id: string;
  fullName: string;
  role?: UserRole;
  company_id?: string | null;
}

const VacancyShow = () => (
  <ShowBase>
    <VacancyShowContent />
  </ShowBase>
);

function VacancyShowContent() {
  const { record, isPending } = useShowContext<Vacancy>();
  const { identity } = useGetIdentity();

  // Fetch company data if company_id exists
  const { data: company, isPending: companyLoading } = useGetOne<CrmCompany>(
    "crm_companies",
    { id: record?.company_id ?? "" },
    { enabled: !!(record && record.company_id) }
  );

  if (isPending || !record) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-muted-foreground">Loading vacancy...</div>
      </div>
    );
  }

  const typedIdentity = identity as IdentityWithRole | undefined;
  const userRole = typedIdentity?.role || "read_only";
  const userCompanyId = typedIdentity?.company_id;

  // Agency users can only edit their own vacancies
  const isOwnVacancy = userCompanyId === record.company_id;
  const canEdit =
    userRole === "admin" ||
    userRole === "internal_recruiter" ||
    (userRole === "agency_user" && isOwnVacancy);

  const statusConfig = VACANCY_STATUS_CONFIG[record.status];
  const now = Date.now();

  return (
    <div className="mt-2 flex pb-2 gap-8">
      <div className="flex-1 space-y-6">
        {/* Header */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Building className="h-6 w-6 text-muted-foreground" />
                <CardTitle className="text-2xl">{record.title}</CardTitle>
                <Badge
                  variant="outline"
                  style={{
                    borderColor: statusConfig.color,
                    color: statusConfig.color,
                  }}
                >
                  {statusConfig.label}
                </Badge>
              </div>
              {canEdit && (
                <Button variant="outline" asChild>
                  <Link to={`/vacancies/${record.id}`}>
                    <Edit className="mr-2 h-4 w-4" />
                    Edit
                  </Link>
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid gap-6 md:grid-cols-3">
              {/* Company */}
              <div className="space-y-3">
                <h3 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide">
                  Company
                </h3>
                <div className="flex items-center gap-2">
                  <Building className="h-4 w-4 text-muted-foreground" />
                  <span>
                    {companyLoading
                      ? "Loading..."
                      : company?.name || "Not specified"}
                  </span>
                </div>
              </div>

              {/* Location */}
              <div className="space-y-3">
                <h3 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide">
                  Location
                </h3>
                <div className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-muted-foreground" />
                  <span>
                    {[
                      record.location_city,
                      record.location_region,
                      record.location_country,
                    ]
                      .filter(Boolean)
                      .join(", ") || "Not specified"}
                    {record.is_remote && " (Remote allowed)"}
                  </span>
                </div>
              </div>

              {/* Positions */}
              <div className="space-y-3">
                <h3 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide">
                  Positions
                </h3>
                <div className="flex items-center gap-2">
                  <Users className="h-4 w-4 text-muted-foreground" />
                  <span>{record.required_count} position(s)</span>
                </div>
              </div>
            </div>

            <Separator className="my-6" />

            <div className="grid gap-6 md:grid-cols-2">
              {/* Rate */}
              <div className="space-y-3">
                <h3 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide">
                  Rate Range
                </h3>
                <div className="flex items-center gap-2">
                  <Euro className="h-4 w-4 text-muted-foreground" />
                  <span>
                    {record.min_rate || record.max_rate
                      ? `€${record.min_rate || "?"} - €${record.max_rate || "?"}/hr`
                      : "Not specified"}
                  </span>
                </div>
              </div>

              {/* Dates */}
              <div className="space-y-3">
                <h3 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide">
                  Timeline
                </h3>
                <div className="space-y-2 text-sm">
                  {record.start_date && (
                    <div className="flex items-center gap-2">
                      <Calendar className="h-4 w-4 text-muted-foreground" />
                      <span>
                        Start: {new Date(record.start_date).toLocaleDateString()}
                      </span>
                    </div>
                  )}
                  {record.end_date && (
                    <div className="flex items-center gap-2">
                      <Calendar className="h-4 w-4 text-muted-foreground" />
                      <span>
                        End: {new Date(record.end_date).toLocaleDateString()}
                      </span>
                    </div>
                  )}
                  {record.application_deadline && (
                    <div className="flex items-center gap-2">
                      <Calendar className="h-4 w-4 text-muted-foreground" />
                      <span>
                        Apply by:{" "}
                        {new Date(record.application_deadline).toLocaleDateString()}
                      </span>
                    </div>
                  )}
                  <div className="text-muted-foreground">
                    Created{" "}
                    {formatDistance(new Date(record.created_at), now, {
                      addSuffix: true,
                    })}
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Description */}
        {record.description && (
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Description</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm whitespace-pre-wrap">{record.description}</p>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Sidebar */}
      <div className="w-80 space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Matching Candidates</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-4">
              Find candidates that match this vacancy criteria.
            </p>
            <Button variant="outline" asChild className="w-full">
              <Link to={`/matching?vacancy_id=${record.id}`}>
                View Matches
              </Link>
            </Button>
          </CardContent>
        </Card>

        <CrmActivityTimeline
          entityType="vacancy"
          entityId={record.id}
          title="Activity"
        />
      </div>
    </div>
  );
}

export default VacancyShow;
