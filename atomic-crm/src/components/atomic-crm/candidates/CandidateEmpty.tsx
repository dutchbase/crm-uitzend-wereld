import { Users } from "lucide-react";
import { useGetIdentity } from "ra-core";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

import { canEnrichCandidates, type UserRole } from "../providers/commons/canAccess";

interface IdentityWithRole {
  id: string;
  fullName: string;
  role?: UserRole;
}

export function CandidateEmpty() {
  const { identity } = useGetIdentity();
  const typedIdentity = identity as IdentityWithRole | undefined;
  const userRole = typedIdentity?.role || "read_only";
  const canCreate = canEnrichCandidates(userRole);

  return (
    <Card className="w-full max-w-md mx-auto mt-8">
      <CardHeader className="text-center">
        <div className="flex justify-center mb-4">
          <Users className="h-12 w-12 text-muted-foreground" />
        </div>
        <CardTitle>No candidates yet</CardTitle>
      </CardHeader>
      <CardContent className="text-center">
        <p className="text-muted-foreground mb-4">
          {canCreate
            ? "Get started by adding your first candidate."
            : "There are no candidates available at this time."}
        </p>
        {canCreate && (
          <Button asChild>
            <Link to="/candidates/create">Add Candidate</Link>
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
