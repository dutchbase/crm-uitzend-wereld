import { formatDistance } from "date-fns";
import { Check, User, Building, Unlock, Clock } from "lucide-react";
import { useState } from "react";
import { useDataProvider, useNotify, useRefresh } from "ra-core";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { useQuery } from "@tanstack/react-query";

import type { CrmDataProvider } from "../../providers/types";

interface UnlockRequest {
  id: string;
  candidate_id: string;
  company_id: string;
  visibility_level: "redacted" | "shared";
  created_at: string;
  candidate?: { id: string; first_name: string; last_name: string };
  company?: { id: string; name: string };
}

/**
 * Unlock Requests Tab
 *
 * Displays pending unlock requests from agencies and allows admins to approve them.
 * Shows:
 * - Pending requests (visibility_level = "redacted")
 * - Recently approved requests (visibility_level = "shared")
 */
export function UnlockRequestsTab() {
  const dataProvider = useDataProvider<CrmDataProvider>();
  const notify = useNotify();
  const refresh = useRefresh();

  const [selectedRequest, setSelectedRequest] = useState<UnlockRequest | null>(
    null
  );
  const [approveDialogOpen, setApproveDialogOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Fetch unlock requests
  const { data: requests, isLoading } = useQuery({
    queryKey: ["unlockRequests"],
    queryFn: () => dataProvider.getUnlockRequests(),
  });

  const handleApprove = async () => {
    if (!selectedRequest) return;

    setIsSubmitting(true);
    try {
      await dataProvider.approveUnlock(selectedRequest.id, reason);
      notify("Unlock approved successfully", { type: "success" });
      setApproveDialogOpen(false);
      setSelectedRequest(null);
      setReason("");
      refresh();
    } catch (error) {
      notify("Failed to approve unlock", { type: "error" });
    } finally {
      setIsSubmitting(false);
    }
  };

  const now = Date.now();

  // Filter pending and approved requests
  const pendingRequests =
    requests?.filter(
      (r: UnlockRequest) => r.visibility_level === "redacted"
    ) || [];
  const approvedRequests =
    requests?.filter((r: UnlockRequest) => r.visibility_level === "shared") ||
    [];

  // Loading state
  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-32 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-2">
        <Unlock className="h-5 w-5 text-muted-foreground" />
        <h3 className="text-lg font-medium">Unlock Requests</h3>
      </div>
      <p className="text-sm text-muted-foreground">
        Review and approve requests from agencies to view full candidate
        profiles.
      </p>

      {/* Pending Requests */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Clock className="h-4 w-4" />
            Pending Requests
            {pendingRequests.length > 0 && (
              <span className="ml-2 bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200 text-xs px-2 py-0.5 rounded-full">
                {pendingRequests.length}
              </span>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {pendingRequests.length === 0 ? (
            <div className="text-muted-foreground text-sm py-4 text-center">
              No pending unlock requests.
            </div>
          ) : (
            <div className="divide-y">
              {pendingRequests.map((request: UnlockRequest) => (
                <div
                  key={request.id}
                  className="flex items-center justify-between py-4 first:pt-0 last:pb-0"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-4 flex-wrap">
                      <div className="flex items-center gap-2">
                        <User className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                        <span className="font-medium truncate">
                          {request.candidate?.first_name}{" "}
                          {request.candidate?.last_name}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <Building className="h-4 w-4 flex-shrink-0" />
                        <span className="truncate">
                          {request.company?.name}
                        </span>
                      </div>
                    </div>
                    <div className="text-sm text-muted-foreground mt-1">
                      Requested{" "}
                      {formatDistance(new Date(request.created_at), now, {
                        addSuffix: true,
                      })}
                    </div>
                  </div>
                  <div className="flex gap-2 ml-4">
                    <Button
                      variant="default"
                      size="sm"
                      onClick={() => {
                        setSelectedRequest(request);
                        setApproveDialogOpen(true);
                      }}
                    >
                      <Check className="h-4 w-4 mr-1" />
                      Approve
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Recently Approved */}
      {approvedRequests.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Recently Approved</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="divide-y">
              {approvedRequests.slice(0, 10).map((request: UnlockRequest) => (
                <div
                  key={request.id}
                  className="py-3 first:pt-0 last:pb-0 text-sm"
                >
                  <span className="font-medium">
                    {request.candidate?.first_name}{" "}
                    {request.candidate?.last_name}
                  </span>
                  <span className="text-muted-foreground">
                    {" "}
                    shared with {request.company?.name}
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Approve Dialog */}
      <Dialog open={approveDialogOpen} onOpenChange={setApproveDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Approve Unlock Request</DialogTitle>
            <DialogDescription>
              This will share the full candidate profile with{" "}
              {selectedRequest?.company?.name}.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="reason">Reason (optional)</Label>
              <Input
                id="reason"
                placeholder="Enter reason for approval..."
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setApproveDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button onClick={handleApprove} disabled={isSubmitting}>
              {isSubmitting ? "Approving..." : "Approve Unlock"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default UnlockRequestsTab;
