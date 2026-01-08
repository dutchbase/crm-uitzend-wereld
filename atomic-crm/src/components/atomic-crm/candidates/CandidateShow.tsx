import { formatDistance } from "date-fns";
import {
  Mail,
  Phone,
  MapPin,
  Linkedin,
  FileText,
  Clock,
  Euro,
  EyeOff,
  Unlock,
  Edit,
} from "lucide-react";
import {
  ShowBase,
  useShowContext,
  useGetIdentity,
  useDataProvider,
  useNotify,
  useRefresh,
} from "ra-core";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

import type { CandidateFull } from "../types/candidates";
import { AVAILABILITY_LABELS } from "../types/candidates";
import {
  canEnrichCandidates,
  canUnlockCandidates,
  type UserRole,
} from "../providers/commons/canAccess";
import type { CrmDataProvider } from "../providers/types";
import { CrmActivityTimeline } from "../crm-activities";

interface IdentityWithRole {
  id: string;
  fullName: string;
  role?: UserRole;
  company_id?: string | null;
}

const CandidateShow = () => (
  <ShowBase>
    <CandidateShowContent />
  </ShowBase>
);

function CandidateShowContent() {
  const { record, isPending } = useShowContext<CandidateFull>();
  const { identity } = useGetIdentity();
  const dataProvider = useDataProvider<CrmDataProvider>();
  const notify = useNotify();
  const refresh = useRefresh();

  if (isPending || !record) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-muted-foreground">Loading candidate...</div>
      </div>
    );
  }

  const typedIdentity = identity as IdentityWithRole | undefined;
  const userRole = typedIdentity?.role || "read_only";
  const userCompanyId = typedIdentity?.company_id;
  const isRedacted = record.is_redacted;
  const canEdit = canEnrichCandidates(userRole);
  const canUnlock = canUnlockCandidates(userRole);
  const isAgencyUser = userRole === "agency_user";

  const handleRequestUnlock = async () => {
    if (!userCompanyId) {
      notify("No company associated with your account", { type: "error" });
      return;
    }

    try {
      await dataProvider.requestUnlock(record.id, userCompanyId);
      notify("Unlock request submitted", { type: "success" });
      refresh();
    } catch (error) {
      notify("Failed to request unlock", { type: "error" });
    }
  };

  const now = Date.now();

  return (
    <div className="mt-2 flex pb-2 gap-8">
      <div className="flex-1 space-y-6">
        {/* Header */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                {isRedacted && (
                  <EyeOff className="h-5 w-5 text-muted-foreground" />
                )}
                <CardTitle className="text-2xl">
                  {record.first_name} {record.last_name}
                </CardTitle>
                {record.current_status && (
                  <Badge variant="outline">{record.current_status}</Badge>
                )}
              </div>
              <div className="flex gap-2">
                {isAgencyUser && isRedacted && (
                  <Button variant="outline" onClick={handleRequestUnlock}>
                    <Unlock className="mr-2 h-4 w-4" />
                    Request Unlock
                  </Button>
                )}
                {canEdit && (
                  <Button variant="outline" asChild>
                    <Link to={`/candidates/${record.id}`}>
                      <Edit className="mr-2 h-4 w-4" />
                      Edit
                    </Link>
                  </Button>
                )}
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {isRedacted && (
              <div className="bg-muted/50 border rounded-md p-3 mb-4">
                <p className="text-sm text-muted-foreground">
                  <EyeOff className="inline h-4 w-4 mr-1" />
                  Contact details are hidden. Request unlock to view full profile.
                </p>
              </div>
            )}

            <div className="grid gap-6 md:grid-cols-2">
              {/* Contact Information */}
              <div className="space-y-3">
                <h3 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide">
                  Contact
                </h3>
                {record.email && !isRedacted && (
                  <div className="flex items-center gap-2">
                    <Mail className="h-4 w-4 text-muted-foreground" />
                    <a
                      href={`mailto:${record.email}`}
                      className="text-primary hover:underline"
                    >
                      {record.email}
                    </a>
                  </div>
                )}
                {record.phone && !isRedacted && (
                  <div className="flex items-center gap-2">
                    <Phone className="h-4 w-4 text-muted-foreground" />
                    <a href={`tel:${record.phone}`}>{record.phone}</a>
                  </div>
                )}
                {record.linkedin_url && !isRedacted && (
                  <div className="flex items-center gap-2">
                    <Linkedin className="h-4 w-4 text-muted-foreground" />
                    <a
                      href={record.linkedin_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-primary hover:underline"
                    >
                      LinkedIn Profile
                    </a>
                  </div>
                )}
                {record.cv_url && !isRedacted && (
                  <div className="flex items-center gap-2">
                    <FileText className="h-4 w-4 text-muted-foreground" />
                    <a
                      href={record.cv_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-primary hover:underline"
                    >
                      View CV
                    </a>
                  </div>
                )}
                {isRedacted && (
                  <p className="text-sm text-muted-foreground italic">
                    Contact details hidden
                  </p>
                )}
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
                      !isRedacted && record.location_city,
                      record.location_region,
                      record.location_country,
                    ]
                      .filter(Boolean)
                      .join(", ") || "Not specified"}
                  </span>
                </div>
              </div>
            </div>

            <Separator className="my-6" />

            <div className="grid gap-6 md:grid-cols-2">
              {/* Availability & Rate */}
              <div className="space-y-3">
                <h3 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide">
                  Availability
                </h3>
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-muted-foreground" />
                  <Badge variant="outline">
                    {AVAILABILITY_LABELS[record.availability]}
                  </Badge>
                </div>
                {record.rate_indication && (
                  <div className="flex items-center gap-2">
                    <Euro className="h-4 w-4 text-muted-foreground" />
                    <span>€{record.rate_indication}/hr</span>
                  </div>
                )}
              </div>

              {/* Meta */}
              <div className="space-y-3">
                <h3 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide">
                  Meta
                </h3>
                {record.source && (
                  <div className="text-sm">
                    <span className="text-muted-foreground">Source: </span>
                    {record.source}
                  </div>
                )}
                <div className="text-sm">
                  <span className="text-muted-foreground">Added: </span>
                  {formatDistance(new Date(record.created_at), now, {
                    addSuffix: true,
                  })}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Branches & Professions */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Skills & Experience</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {record.branches && record.branches.length > 0 && (
              <div>
                <h4 className="text-sm font-medium mb-2">Branches</h4>
                <div className="flex flex-wrap gap-2">
                  {record.branches.map((branch) => (
                    <Badge key={branch} variant="secondary">
                      {branch}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
            {record.professions && record.professions.length > 0 && (
              <div>
                <h4 className="text-sm font-medium mb-2">Professions</h4>
                <div className="flex flex-wrap gap-2">
                  {record.professions.map((profession) => (
                    <Badge key={profession}>{profession}</Badge>
                  ))}
                </div>
              </div>
            )}
            {record.tags && record.tags.length > 0 && (
              <div>
                <h4 className="text-sm font-medium mb-2">Tags</h4>
                <div className="flex flex-wrap gap-2">
                  {record.tags.map((tag) => (
                    <Badge key={tag} variant="outline">
                      {tag}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Notes (only for internal users) */}
        {!isRedacted && record.notes && (
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Internal Notes</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm whitespace-pre-wrap">{record.notes}</p>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Activity sidebar */}
      <div className="w-80">
        <CrmActivityTimeline
          entityType="candidate"
          entityId={record.id}
          title="Activity"
        />
      </div>
    </div>
  );
}

export default CandidateShow;
