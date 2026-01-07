import { formatDistance } from "date-fns";
import { Check, X, User, Building, Unlock } from "lucide-react";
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
import { useQuery } from "@tanstack/react-query";

import type { CrmDataProvider } from "../providers/types";

interface UnlockRequest {
  id: string;
  candidate_id: string;
  company_id: string;
  visibility_level: "redacted" | "shared";
  created_at: string;
  candidate?: { id: string; first_name: string; last_name: string };
  company?: { id: string; name: string };
}

export function UnlockRequestsPage() {
  const dataProvider = useDataProvider<CrmDataProvider>();
  const notify = useNotify();
  const refresh = useRefresh();

  const [selectedRequest, setSelectedRequest] = useState<UnlockRequest | null>(
    null
  );
  const [approveDialogOpen, setApproveDialogOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Fetch pending unlock requests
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

  return (
    <div className="mt-4 space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Unlock className="h-5 w-5" />
            <CardTitle>Pending Unlock Requests</CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-muted-foreground">Loading requests...</div>
          ) : !requests?.length ? (
            <div className="text-muted-foreground">
              No pending unlock requests.
            </div>
          ) : (
            <div className="divide-y">
              {requests
                .filter((r: UnlockRequest) => r.visibility_level === "redacted")
                .map((request: UnlockRequest) => (
                  <div
                    key={request.id}
                    className="flex items-center justify-between py-4"
                  >
                    <div className="flex-1">
                      <div className="flex items-center gap-4">
                        <div className="flex items-center gap-2">
                          <User className="h-4 w-4 text-muted-foreground" />
                          <span className="font-medium">
                            {request.candidate?.first_name}{" "}
                            {request.candidate?.last_name}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 text-muted-foreground">
                          <Building className="h-4 w-4" />
                          <span>{request.company?.name}</span>
                        </div>
                      </div>
                      <div className="text-sm text-muted-foreground mt-1">
                        Requested{" "}
                        {formatDistance(new Date(request.created_at), now, {
                          addSuffix: true,
                        })}
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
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
      {requests?.filter((r: UnlockRequest) => r.visibility_level === "shared")
        .length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Recently Approved</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="divide-y">
              {requests
                .filter((r: UnlockRequest) => r.visibility_level === "shared")
                .slice(0, 10)
                .map((request: UnlockRequest) => (
                  <div key={request.id} className="py-3 text-sm">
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

export default UnlockRequestsPage;
