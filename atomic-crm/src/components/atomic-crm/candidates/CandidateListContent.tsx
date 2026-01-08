import { formatDistance } from "date-fns";
import { EyeOff, MapPin, Clock } from "lucide-react";
import { RecordContextProvider, useListContext } from "ra-core";
import { Link } from "react-router-dom";
import { Badge } from "@/components/ui/badge";

import type { CandidateFull } from "../types/candidates";
import { AVAILABILITY_LABELS } from "../types/candidates";

export function CandidateListContent() {
  const { data: candidates, isPending, error } = useListContext<CandidateFull>();

  if (isPending) {
    return (
      <div className="p-4 text-muted-foreground">Loading candidates...</div>
    );
  }

  if (error) {
    return (
      <div className="p-4 text-destructive">
        Error loading candidates: {error.message}
      </div>
    );
  }

  if (!candidates?.length) {
    return (
      <div className="p-4 text-muted-foreground">No candidates found.</div>
    );
  }

  const now = Date.now();

  return (
    <div className="divide-y">
      {candidates.map((candidate) => (
        <RecordContextProvider key={candidate.id} value={candidate}>
          <CandidateRow candidate={candidate} now={now} />
        </RecordContextProvider>
      ))}
    </div>
  );
}

function CandidateRow({
  candidate,
  now,
}: {
  candidate: CandidateFull;
  now: number;
}) {
  const isRedacted = candidate.is_redacted;

  return (
    <Link
      to={`/candidates/${candidate.id}/show`}
      className="flex items-center justify-between p-4 hover:bg-muted/50 transition-colors"
    >
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          {isRedacted && (
            <EyeOff className="h-4 w-4 text-muted-foreground" title="Redacted" />
          )}
          <span className="font-medium">
            {candidate.first_name} {candidate.last_name}
          </span>
          {candidate.current_status && (
            <Badge variant="outline" className="text-xs">
              {candidate.current_status}
            </Badge>
          )}
        </div>

        <div className="flex items-center gap-4 text-sm text-muted-foreground">
          {(candidate.location_country || candidate.location_region) && (
            <span className="flex items-center gap-1">
              <MapPin className="h-3 w-3" />
              {[candidate.location_region, candidate.location_country]
                .filter(Boolean)
                .join(", ")}
            </span>
          )}
          <span className="flex items-center gap-1">
            <Clock className="h-3 w-3" />
            {AVAILABILITY_LABELS[candidate.availability]}
          </span>
          {candidate.rate_indication && (
            <span>€{candidate.rate_indication}/hr</span>
          )}
        </div>

        {(candidate.branches?.length || candidate.professions?.length) && (
          <div className="flex flex-wrap gap-1 mt-2">
            {candidate.branches?.slice(0, 2).map((branch) => (
              <Badge key={branch} variant="secondary" className="text-xs">
                {branch}
              </Badge>
            ))}
            {candidate.professions?.slice(0, 2).map((profession) => (
              <Badge key={profession} variant="outline" className="text-xs">
                {profession}
              </Badge>
            ))}
          </div>
        )}
      </div>

      <div className="text-right text-sm text-muted-foreground">
        {formatDistance(new Date(candidate.created_at), now, {
          addSuffix: true,
        })}
      </div>
    </Link>
  );
}
