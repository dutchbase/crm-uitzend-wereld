import { useGetList, useListFilterContext } from "ra-core";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { X } from "lucide-react";

import type { Branch, Profession, CandidateStatus } from "../types/candidates";
import { AVAILABILITY_LABELS, type CandidateAvailability } from "../types/candidates";

export function CandidateListFilter() {
  const { filterValues, setFilters } = useListFilterContext();

  // Load taxonomy data for dropdowns
  const { data: branches } = useGetList<Branch>("branches", {
    filter: { is_active: true },
    pagination: { page: 1, perPage: 100 },
    sort: { field: "name", order: "ASC" },
  });

  const { data: professions } = useGetList<Profession>("professions", {
    filter: { is_active: true },
    pagination: { page: 1, perPage: 100 },
    sort: { field: "name", order: "ASC" },
  });

  const { data: statuses } = useGetList<CandidateStatus>("candidate_statuses", {
    filter: { is_active: true },
    pagination: { page: 1, perPage: 100 },
    sort: { field: "sort_order", order: "ASC" },
  });

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newFilters = { ...filterValues };
    if (e.target.value) {
      newFilters.q = e.target.value;
    } else {
      delete newFilters.q;
    }
    setFilters(newFilters, undefined);
  };

  // Helper to format value for Postgres array contains filter (@cs)
  // Wraps in quotes if the value contains special characters
  const formatArrayFilter = (value: string): string => {
    if (/[,\s]/.test(value)) {
      return `{"${value}"}`;
    }
    return `{${value}}`;
  };

  // Get display value for branch filter (extract name from filter value)
  const getBranchDisplayValue = (): string => {
    const filterVal = filterValues["branches@cs"];
    if (!filterVal) return "all";
    // Extract name from {name} or {"name"}
    const match = filterVal.match(/^\{\"?([^\"]+)\"?\}$/);
    return match ? match[1] : "all";
  };

  // Get display value for profession filter
  const getProfessionDisplayValue = (): string => {
    const filterVal = filterValues["professions@cs"];
    if (!filterVal) return "all";
    const match = filterVal.match(/^\{\"?([^\"]+)\"?\}$/);
    return match ? match[1] : "all";
  };

  const handleBranchChange = (value: string) => {
    const newFilters = { ...filterValues };
    if (value && value !== "all") {
      newFilters["branches@cs"] = formatArrayFilter(value);
    } else {
      delete newFilters["branches@cs"];
    }
    setFilters(newFilters, undefined);
  };

  const handleProfessionChange = (value: string) => {
    const newFilters = { ...filterValues };
    if (value && value !== "all") {
      newFilters["professions@cs"] = formatArrayFilter(value);
    } else {
      delete newFilters["professions@cs"];
    }
    setFilters(newFilters, undefined);
  };

  const handleStatusChange = (value: string) => {
    const newFilters = { ...filterValues };
    if (value && value !== "all") {
      newFilters["current_status"] = value;
    } else {
      delete newFilters["current_status"];
    }
    setFilters(newFilters, undefined);
  };

  const handleAvailabilityChange = (value: string) => {
    const newFilters = { ...filterValues };
    if (value && value !== "all") {
      newFilters["availability"] = value;
    } else {
      delete newFilters["availability"];
    }
    setFilters(newFilters, undefined);
  };

  // Check if any filters are active
  const hasActiveFilters = Boolean(
    filterValues.q ||
      filterValues["branches@cs"] ||
      filterValues["professions@cs"] ||
      filterValues["current_status"] ||
      (filterValues.availability && filterValues.availability !== "all")
  );

  // Clear all filters
  const handleClearFilters = () => {
    setFilters({}, undefined);
  };

  return (
    <Card className="w-64 shrink-0">
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-medium">Filters</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Search */}
        <div className="space-y-2">
          <Label htmlFor="search">Search</Label>
          <Input
            id="search"
            placeholder="Search candidates..."
            value={filterValues.q || ""}
            onChange={handleSearchChange}
          />
        </div>

        {/* Branch filter - uses branches@cs with branch name */}
        <div className="space-y-2">
          <Label>Branch</Label>
          <Select
            value={getBranchDisplayValue()}
            onValueChange={handleBranchChange}
          >
            <SelectTrigger>
              <SelectValue placeholder="All branches" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All branches</SelectItem>
              {branches?.map((branch) => (
                <SelectItem key={branch.id} value={branch.name}>
                  {branch.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Profession filter - uses professions@cs with profession name */}
        <div className="space-y-2">
          <Label>Profession</Label>
          <Select
            value={getProfessionDisplayValue()}
            onValueChange={handleProfessionChange}
          >
            <SelectTrigger>
              <SelectValue placeholder="All professions" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All professions</SelectItem>
              {professions?.map((profession) => (
                <SelectItem key={profession.id} value={profession.name}>
                  {profession.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Status filter - uses current_status with status name */}
        <div className="space-y-2">
          <Label>Status</Label>
          <Select
            value={filterValues["current_status"] || "all"}
            onValueChange={handleStatusChange}
          >
            <SelectTrigger>
              <SelectValue placeholder="All statuses" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              {statuses?.map((status) => (
                <SelectItem key={status.id} value={status.name}>
                  {status.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Availability filter */}
        <div className="space-y-2">
          <Label>Availability</Label>
          <Select
            value={filterValues.availability || "all"}
            onValueChange={handleAvailabilityChange}
          >
            <SelectTrigger>
              <SelectValue placeholder="Any availability" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Any availability</SelectItem>
              {(Object.entries(AVAILABILITY_LABELS) as [CandidateAvailability, string][]).map(
                ([value, label]) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ),
              )}
            </SelectContent>
          </Select>
        </div>

        {/* Clear filters button */}
        {hasActiveFilters && (
          <div className="pt-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handleClearFilters}
              className="w-full"
            >
              <X className="mr-2 h-4 w-4" />
              Clear filters
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
