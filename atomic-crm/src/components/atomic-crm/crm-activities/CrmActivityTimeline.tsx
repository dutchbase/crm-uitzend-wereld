import { formatDistance } from "date-fns";
import {
  Phone,
  Mail,
  FileText,
  RefreshCw,
  Users,
  CheckSquare,
  Unlock,
  CheckCircle,
  PlusCircle,
} from "lucide-react";
import { useState } from "react";
import { useDataProvider, useGetIdentity, useNotify } from "ra-core";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import type { CrmActivity, CrmActivityType, EntityType } from "../types/activities";
import { ACTIVITY_TYPE_CONFIG } from "../types/activities";
import type { CrmDataProvider } from "../providers/types";
import { canEnrichCandidates, type UserRole } from "../providers/commons/canAccess";

const ICON_MAP: Record<CrmActivityType, React.ElementType> = {
  call: Phone,
  email: Mail,
  note: FileText,
  status_change: RefreshCw,
  meeting: Users,
  task: CheckSquare,
  unlock_request: Unlock,
  unlock_granted: CheckCircle,
};

interface CrmActivityTimelineProps {
  entityType: EntityType;
  entityId: string;
  title?: string;
}

interface IdentityWithRole {
  id: string;
  fullName: string;
  role?: UserRole;
}

export function CrmActivityTimeline({
  entityType,
  entityId,
  title = "Activity",
}: CrmActivityTimelineProps) {
  const dataProvider = useDataProvider<CrmDataProvider>();
  const { identity } = useGetIdentity();
  const notify = useNotify();
  const queryClient = useQueryClient();

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [newActivity, setNewActivity] = useState({
    activity_type: "note" as CrmActivityType,
    summary: "",
    description: "",
  });

  const typedIdentity = identity as IdentityWithRole | undefined;
  const userRole = typedIdentity?.role || "read_only";
  const canCreate = canEnrichCandidates(userRole);

  // Fetch activities
  const { data: activities, isLoading } = useQuery({
    queryKey: ["crm_activities", entityType, entityId],
    queryFn: () => dataProvider.getCrmActivities(entityType, entityId),
    enabled: !!entityId,
  });

  const handleCreateActivity = async () => {
    if (!newActivity.summary.trim()) {
      notify("Summary is required", { type: "error" });
      return;
    }

    setIsSubmitting(true);
    try {
      await dataProvider.createCrmActivity({
        entity_type: entityType,
        entity_id: entityId,
        activity_type: newActivity.activity_type,
        summary: newActivity.summary,
        description: newActivity.description || undefined,
      });

      notify("Activity logged successfully", { type: "success" });
      setIsDialogOpen(false);
      setNewActivity({ activity_type: "note", summary: "", description: "" });
      queryClient.invalidateQueries({
        queryKey: ["crm_activities", entityType, entityId],
      });
    } catch (error) {
      notify("Failed to create activity", { type: "error" });
    } finally {
      setIsSubmitting(false);
    }
  };

  const now = Date.now();

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg">{title}</CardTitle>
          {canCreate && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsDialogOpen(true)}
            >
              <PlusCircle className="h-4 w-4 mr-1" />
              Log Activity
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="text-muted-foreground text-sm">Loading activities...</div>
        ) : !activities?.length ? (
          <div className="text-muted-foreground text-sm">
            No activities recorded yet.
          </div>
        ) : (
          <div className="space-y-4">
            {activities.map((activity: CrmActivity) => {
              const config = ACTIVITY_TYPE_CONFIG[activity.activity_type];
              const IconComponent = ICON_MAP[activity.activity_type] || FileText;

              return (
                <div key={activity.id} className="flex gap-3">
                  <div
                    className="flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center"
                    style={{ backgroundColor: `${config.color}20` }}
                  >
                    <IconComponent
                      className="h-4 w-4"
                      style={{ color: config.color }}
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-medium text-sm">
                        {activity.summary}
                      </span>
                      <span
                        className="text-xs px-2 py-0.5 rounded-full"
                        style={{
                          backgroundColor: `${config.color}20`,
                          color: config.color,
                        }}
                      >
                        {config.label}
                      </span>
                    </div>
                    {activity.description && (
                      <p className="text-sm text-muted-foreground mb-1">
                        {activity.description}
                      </p>
                    )}
                    <div className="text-xs text-muted-foreground">
                      {formatDistance(new Date(activity.created_at), now, {
                        addSuffix: true,
                      })}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>

      {/* Create Activity Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Log Activity</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Activity Type</Label>
              <Select
                value={newActivity.activity_type}
                onValueChange={(value) =>
                  setNewActivity({
                    ...newActivity,
                    activity_type: value as CrmActivityType,
                  })
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(
                    Object.entries(ACTIVITY_TYPE_CONFIG) as [
                      CrmActivityType,
                      { label: string }
                    ][]
                  )
                    .filter(
                      ([type]) =>
                        !["unlock_request", "unlock_granted", "status_change"].includes(
                          type
                        )
                    )
                    .map(([type, config]) => (
                      <SelectItem key={type} value={type}>
                        {config.label}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Summary *</Label>
              <Input
                placeholder="Brief description of the activity..."
                value={newActivity.summary}
                onChange={(e) =>
                  setNewActivity({ ...newActivity, summary: e.target.value })
                }
              />
            </div>
            <div className="space-y-2">
              <Label>Details (optional)</Label>
              <Textarea
                placeholder="Additional details..."
                value={newActivity.description}
                onChange={(e) =>
                  setNewActivity({ ...newActivity, description: e.target.value })
                }
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleCreateActivity} disabled={isSubmitting}>
              {isSubmitting ? "Saving..." : "Log Activity"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}

export default CrmActivityTimeline;
