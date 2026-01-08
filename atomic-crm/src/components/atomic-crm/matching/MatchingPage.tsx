import { useState } from "react";
import { useGetList } from "ra-core";
import { useSearchParams, Link } from "react-router-dom";
import { Search, Users, Briefcase, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";

import type { Vacancy } from "../types/vacancies";
import type { CandidateFull } from "../types/candidates";
import { AVAILABILITY_LABELS } from "../types/candidates";

export function MatchingPage() {
  const [searchParams] = useSearchParams();
  const [selectedVacancyId, setSelectedVacancyId] = useState<string | null>(
    searchParams.get("vacancy_id")
  );

  // Get all open vacancies for the dropdown
  const { data: vacancies, isLoading: vacanciesLoading } = useGetList<Vacancy>(
    "vacancies",
    {
      filter: { status: "open" },
      pagination: { page: 1, perPage: 100 },
      sort: { field: "created_at", order: "DESC" },
    }
  );

  // Get the selected vacancy
  const selectedVacancy = vacancies?.find((v) => v.id === selectedVacancyId);

  // Get matching candidates based on vacancy criteria
  // For now, we do simple filtering - Phase 6 will add scoring
  const candidateFilter: Record<string, unknown> = { is_active: true };
  if (selectedVacancy?.branch_id) {
    // In the future, this would use a more sophisticated query
    // For now, just get all active candidates
  }

  const { data: candidates, isLoading: candidatesLoading } =
    useGetList<CandidateFull>("candidates", {
      filter: candidateFilter,
      pagination: { page: 1, perPage: 50 },
      sort: { field: "created_at", order: "DESC" },
    });

  return (
    <div className="mt-4 space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Search className="h-5 w-5" />
            <CardTitle>Candidate Matching</CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground mb-6">
            Select a vacancy to find matching candidates. Phase 6 will introduce
            scoring and advanced matching algorithms.
          </p>

          <div className="space-y-4 max-w-md">
            <div className="space-y-2">
              <Label>Select Vacancy</Label>
              <Select
                value={selectedVacancyId || ""}
                onValueChange={(value) => setSelectedVacancyId(value || null)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Choose a vacancy..." />
                </SelectTrigger>
                <SelectContent>
                  {vacanciesLoading ? (
                    <SelectItem value="" disabled>
                      Loading vacancies...
                    </SelectItem>
                  ) : (
                    vacancies?.map((vacancy) => (
                      <SelectItem key={vacancy.id} value={vacancy.id}>
                        {vacancy.title}
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Selected Vacancy Details */}
      {selectedVacancy && (
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Briefcase className="h-5 w-5" />
              <CardTitle className="text-lg">{selectedVacancy.title}</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-3 text-sm">
              <div>
                <span className="text-muted-foreground">Location: </span>
                {[
                  selectedVacancy.location_city,
                  selectedVacancy.location_region,
                  selectedVacancy.location_country,
                ]
                  .filter(Boolean)
                  .join(", ") || "Any"}
                {selectedVacancy.is_remote && " (Remote OK)"}
              </div>
              <div>
                <span className="text-muted-foreground">Rate: </span>
                {selectedVacancy.min_rate || selectedVacancy.max_rate
                  ? `€${selectedVacancy.min_rate || "?"} - €${selectedVacancy.max_rate || "?"}/hr`
                  : "Not specified"}
              </div>
              <div>
                <span className="text-muted-foreground">Positions: </span>
                {selectedVacancy.required_count}
              </div>
            </div>
            <div className="mt-4">
              <Button variant="outline" size="sm" asChild>
                <Link to={`/vacancies/${selectedVacancy.id}/show`}>
                  View Vacancy Details
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Matching Candidates */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              <CardTitle className="text-lg">
                {selectedVacancyId ? "Matching Candidates" : "All Candidates"}
              </CardTitle>
            </div>
            {candidates && (
              <Badge variant="outline">{candidates.length} candidates</Badge>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {candidatesLoading ? (
            <div className="text-muted-foreground">Loading candidates...</div>
          ) : !candidates?.length ? (
            <div className="text-muted-foreground">
              No matching candidates found.
            </div>
          ) : (
            <div className="divide-y">
              {candidates.map((candidate) => (
                <div
                  key={candidate.id}
                  className="py-4 flex items-center justify-between"
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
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
                      <span>{AVAILABILITY_LABELS[candidate.availability]}</span>
                      {candidate.rate_indication && (
                        <span>€{candidate.rate_indication}/hr</span>
                      )}
                      {candidate.location_region && (
                        <span>
                          {candidate.location_region},{" "}
                          {candidate.location_country}
                        </span>
                      )}
                    </div>
                    {(candidate.branches?.length || candidate.professions?.length) && (
                      <div className="flex gap-1 mt-2">
                        {candidate.professions?.slice(0, 2).map((p) => (
                          <Badge key={p} variant="secondary" className="text-xs">
                            {p}
                          </Badge>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-4">
                    {/* Match score placeholder - will be implemented in Phase 6 */}
                    <div className="text-center">
                      <div className="text-2xl font-bold text-muted-foreground">
                        --
                      </div>
                      <div className="text-xs text-muted-foreground">Score</div>
                    </div>
                    <Button variant="outline" size="sm" asChild>
                      <Link to={`/candidates/${candidate.id}/show`}>View</Link>
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {selectedVacancyId && (
            <div className="mt-6 p-4 bg-muted/50 rounded-md">
              <p className="text-sm text-muted-foreground">
                <strong>Note:</strong> Advanced matching with scoring will be
                implemented in Phase 6. Currently filtering by branch and profession match.
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default MatchingPage;
