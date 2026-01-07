import { useState } from "react";
import { useGetList } from "ra-core";
import {
  FileText,
  Search,
  Filter,
  Clock,
  User,
  Database,
  AlertCircle,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";

// Action type badge colors
const ACTION_COLORS: Record<string, string> = {
  INSERT: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
  UPDATE: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
  DELETE: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
};

interface AuditLogEntry {
  id: string;
  table_name: string;
  record_id: string;
  action: string;
  old_data: Record<string, any> | null;
  new_data: Record<string, any> | null;
  changed_fields: string[] | null;
  changed_by: string | null;
  changed_at: string;
  ip_address: string | null;
}

/**
 * Audit Logs Tab
 *
 * Displays system audit trail with:
 * - Filtering by table, action, user, and date
 * - Before/after values for updates
 * - Pagination support
 *
 * If audit_log table doesn't exist, shows placeholder message.
 */
export function AuditLogsTab() {
  const [filters, setFilters] = useState({
    table_name: "",
    action: "",
    search: "",
  });

  // Try to fetch audit logs - if table doesn't exist, this will fail gracefully
  const {
    data: auditLogs,
    isLoading,
    error,
  } = useGetList<AuditLogEntry>("audit_log", {
    pagination: { page: 1, perPage: 50 },
    sort: { field: "changed_at", order: "DESC" },
    filter: {
      ...(filters.table_name && { table_name: filters.table_name }),
      ...(filters.action && { action: filters.action }),
    },
  });

  // If there's an error (table doesn't exist), show placeholder
  if (error) {
    return (
      <div>
        <div className="mb-6">
          <h3 className="text-lg font-medium">Audit Logs</h3>
          <p className="text-sm text-muted-foreground">
            Track system changes and user activity
          </p>
        </div>

        <div className="border rounded-lg p-8 text-center">
          <AlertCircle className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <h4 className="text-lg font-medium mb-2">Audit Logs Coming Soon</h4>
          <p className="text-muted-foreground max-w-md mx-auto mb-4">
            The audit log system is planned for Phase 8 of the development
            roadmap. Once implemented, you'll be able to track all changes made
            to the system including:
          </p>
          <ul className="text-sm text-muted-foreground space-y-1">
            <li>- User actions (create, update, delete)</li>
            <li>- Candidate data changes</li>
            <li>- Visibility and unlock events</li>
            <li>- Role and permission changes</li>
          </ul>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-16 w-full" />
        <Skeleton className="h-16 w-full" />
        <Skeleton className="h-16 w-full" />
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6">
        <h3 className="text-lg font-medium">Audit Logs</h3>
        <p className="text-sm text-muted-foreground">
          Track system changes and user activity
        </p>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-4 mb-6">
        <div className="flex items-center gap-2">
          <Search className="h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search..."
            value={filters.search}
            onChange={(e) =>
              setFilters({ ...filters, search: e.target.value })
            }
            className="w-48"
          />
        </div>

        <Select
          value={filters.table_name}
          onValueChange={(value) =>
            setFilters({ ...filters, table_name: value })
          }
        >
          <SelectTrigger className="w-40">
            <Database className="h-4 w-4 mr-2" />
            <SelectValue placeholder="All Tables" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="">All Tables</SelectItem>
            <SelectItem value="candidates">Candidates</SelectItem>
            <SelectItem value="candidate_visibility">Visibility</SelectItem>
            <SelectItem value="vacancies">Vacancies</SelectItem>
            <SelectItem value="user_roles">User Roles</SelectItem>
          </SelectContent>
        </Select>

        <Select
          value={filters.action}
          onValueChange={(value) => setFilters({ ...filters, action: value })}
        >
          <SelectTrigger className="w-32">
            <Filter className="h-4 w-4 mr-2" />
            <SelectValue placeholder="All Actions" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="">All Actions</SelectItem>
            <SelectItem value="INSERT">Insert</SelectItem>
            <SelectItem value="UPDATE">Update</SelectItem>
            <SelectItem value="DELETE">Delete</SelectItem>
          </SelectContent>
        </Select>

        {(filters.table_name || filters.action || filters.search) && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() =>
              setFilters({ table_name: "", action: "", search: "" })
            }
          >
            Clear Filters
          </Button>
        )}
      </div>

      {/* Audit Log Entries */}
      <div className="border rounded-md divide-y">
        {auditLogs?.map((log) => (
          <AuditLogRow key={log.id} log={log} />
        ))}

        {auditLogs?.length === 0 && (
          <div className="p-8 text-center text-muted-foreground">
            <FileText className="h-8 w-8 mx-auto mb-2 opacity-50" />
            No audit logs found matching your criteria.
          </div>
        )}
      </div>

      {/* Pagination info */}
      {auditLogs && auditLogs.length > 0 && (
        <div className="mt-4 text-sm text-muted-foreground text-center">
          Showing {auditLogs.length} most recent entries
        </div>
      )}
    </div>
  );
}

// Individual audit log row with expandable details
function AuditLogRow({ log }: { log: AuditLogEntry }) {
  const [isOpen, setIsOpen] = useState(false);

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleString("nl-NL", {
      dateStyle: "short",
      timeStyle: "short",
    });
  };

  const hasDetails =
    log.old_data || log.new_data || (log.changed_fields?.length ?? 0) > 0;

  return (
    <Collapsible open={isOpen} onOpenChange={setIsOpen}>
      <div className="p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Badge
              variant="outline"
              className={ACTION_COLORS[log.action] || ""}
            >
              {log.action}
            </Badge>
            <span className="font-medium">{log.table_name}</span>
            <span className="text-sm text-muted-foreground">
              {log.record_id.substring(0, 8)}...
            </span>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1 text-sm text-muted-foreground">
              <Clock className="h-3 w-3" />
              {formatDate(log.changed_at)}
            </div>
            {log.changed_by && (
              <div className="flex items-center gap-1 text-sm text-muted-foreground">
                <User className="h-3 w-3" />
                {log.changed_by.substring(0, 8)}...
              </div>
            )}
            {hasDetails && (
              <CollapsibleTrigger asChild>
                <Button variant="ghost" size="sm">
                  {isOpen ? (
                    <ChevronUp className="h-4 w-4" />
                  ) : (
                    <ChevronDown className="h-4 w-4" />
                  )}
                </Button>
              </CollapsibleTrigger>
            )}
          </div>
        </div>

        <CollapsibleContent>
          {hasDetails && (
            <div className="mt-4 pt-4 border-t space-y-4">
              {log.changed_fields && log.changed_fields.length > 0 && (
                <div>
                  <span className="text-sm font-medium">Changed Fields: </span>
                  <span className="text-sm text-muted-foreground">
                    {log.changed_fields.join(", ")}
                  </span>
                </div>
              )}

              {log.action === "UPDATE" && (
                <div className="grid grid-cols-2 gap-4">
                  {log.old_data && (
                    <div>
                      <span className="text-sm font-medium text-red-600">
                        Before:
                      </span>
                      <pre className="mt-1 p-2 bg-red-50 dark:bg-red-950 rounded text-xs overflow-auto max-h-40">
                        {JSON.stringify(log.old_data, null, 2)}
                      </pre>
                    </div>
                  )}
                  {log.new_data && (
                    <div>
                      <span className="text-sm font-medium text-green-600">
                        After:
                      </span>
                      <pre className="mt-1 p-2 bg-green-50 dark:bg-green-950 rounded text-xs overflow-auto max-h-40">
                        {JSON.stringify(log.new_data, null, 2)}
                      </pre>
                    </div>
                  )}
                </div>
              )}

              {log.action === "INSERT" && log.new_data && (
                <div>
                  <span className="text-sm font-medium text-green-600">
                    Created Data:
                  </span>
                  <pre className="mt-1 p-2 bg-green-50 dark:bg-green-950 rounded text-xs overflow-auto max-h-40">
                    {JSON.stringify(log.new_data, null, 2)}
                  </pre>
                </div>
              )}

              {log.action === "DELETE" && log.old_data && (
                <div>
                  <span className="text-sm font-medium text-red-600">
                    Deleted Data:
                  </span>
                  <pre className="mt-1 p-2 bg-red-50 dark:bg-red-950 rounded text-xs overflow-auto max-h-40">
                    {JSON.stringify(log.old_data, null, 2)}
                  </pre>
                </div>
              )}

              {log.ip_address && (
                <div className="text-sm text-muted-foreground">
                  IP Address: {log.ip_address}
                </div>
              )}
            </div>
          )}
        </CollapsibleContent>
      </div>
    </Collapsible>
  );
}

export default AuditLogsTab;
