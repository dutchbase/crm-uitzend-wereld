import { useState } from "react";
import {
  useGetList,
  useUpdate,
  useNotify,
  useRefresh,
  useDataProvider,
} from "ra-core";
import { useMutation } from "@tanstack/react-query";
import {
  Plus,
  Edit,
  UserCog,
  Mail,
  Shield,
  ShieldOff,
  UserX,
  UserCheck,
} from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";

import type { Sale } from "../../types";
import type { CrmDataProvider } from "../../providers/types";
import type { UserRole } from "../../providers/commons/canAccess";

// Role display configuration
const ROLE_CONFIG: Record<
  UserRole,
  { label: string; color: string; description: string }
> = {
  admin: {
    label: "Admin",
    color: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
    description: "Full system access",
  },
  internal_recruiter: {
    label: "Internal Recruiter",
    color: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
    description: "Manages candidates and vacancies",
  },
  call_agent: {
    label: "Call Agent",
    color: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
    description: "Enriches candidate data",
  },
  agency_user: {
    label: "Agency User",
    color:
      "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200",
    description: "External agency access",
  },
  read_only: {
    label: "Read Only",
    color: "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200",
    description: "View-only access",
  },
};

interface UserWithRole extends Sale {
  role?: UserRole;
  company_id?: string | null;
}

/**
 * User Management Tab
 *
 * Displays a list of all users with their roles.
 * Allows admins to:
 * - View all users
 * - Change user roles
 * - Enable/disable users
 * - Navigate to create new users
 */
export function UserManagementTab() {
  const notify = useNotify();
  const refresh = useRefresh();
  const [update] = useUpdate();
  const dataProvider = useDataProvider<CrmDataProvider>();

  const [isRoleDialogOpen, setIsRoleDialogOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<UserWithRole | null>(null);
  const [selectedRole, setSelectedRole] = useState<UserRole>("internal_recruiter");

  // Fetch all users
  const { data: users, isLoading } = useGetList<Sale>("sales", {
    pagination: { page: 1, perPage: 100 },
    sort: { field: "first_name", order: "ASC" },
  });

  // Fetch user roles (if table exists)
  // Note: user_roles table uses user_id as primary key (not id), so we must specify sort explicitly
  const { data: userRoles, isLoading: isLoadingRoles } = useGetList("user_roles", {
    pagination: { page: 1, perPage: 100 },
    sort: { field: "user_id", order: "ASC" },
  });

  // Combine users with their roles
  // Note: role.id is mapped from user_id by the dataProvider lifecycle callback
  const usersWithRoles: UserWithRole[] =
    users?.map((user) => {
      const userRole = userRoles?.find((role: any) => role.id === user.user_id);
      return {
        ...user,
        role: userRole?.role as UserRole | undefined,
        company_id: userRole?.company_id,
      };
    }) ?? [];

  // Toggle user disabled status
  const handleToggleDisabled = async (user: Sale) => {
    try {
      await dataProvider.salesUpdate(user.id, {
        disabled: !user.disabled,
      });
      notify(user.disabled ? "User enabled" : "User disabled", {
        type: "success",
      });
      refresh();
    } catch (error) {
      notify("Failed to update user", { type: "error" });
    }
  };

  // Toggle administrator status
  const handleToggleAdmin = async (user: Sale) => {
    try {
      await dataProvider.salesUpdate(user.id, {
        administrator: !user.administrator,
      });
      notify(
        user.administrator
          ? "Admin privileges removed"
          : "Admin privileges granted",
        { type: "success" }
      );
      refresh();
    } catch (error) {
      notify("Failed to update user", { type: "error" });
    }
  };

  // Open role change dialog
  const handleOpenRoleDialog = (user: UserWithRole) => {
    setSelectedUser(user);
    setSelectedRole(user.role || "internal_recruiter");
    setIsRoleDialogOpen(true);
  };

  // Get role display for a user
  const getRoleDisplay = (user: UserWithRole) => {
    // Prefer user_roles table, fall back to administrator flag
    if (user.role) {
      const config = ROLE_CONFIG[user.role];
      return (
        <Badge variant="outline" className={config.color}>
          {config.label}
        </Badge>
      );
    }

    // Legacy: use administrator flag
    if (user.administrator) {
      return (
        <Badge
          variant="outline"
          className="bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200"
        >
          Admin (Legacy)
        </Badge>
      );
    }

    // No role assigned - show neutral indicator
    return (
      <Badge
        variant="outline"
        className="bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400"
      >
        No Role Assigned
      </Badge>
    );
  };

  if (isLoading || isLoadingRoles) {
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
      <div className="flex justify-between items-center mb-6">
        <div>
          <h3 className="text-lg font-medium">User Management</h3>
          <p className="text-sm text-muted-foreground">
            Manage users and their access levels
          </p>
        </div>
        <Button asChild>
          <Link to="/sales/create">
            <Plus className="h-4 w-4 mr-2" />
            Add User
          </Link>
        </Button>
      </div>

      <div className="border rounded-md divide-y">
        {usersWithRoles?.map((user) => (
          <div
            key={user.id}
            className="flex items-center justify-between p-4 hover:bg-muted/50"
          >
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center">
                {user.avatar?.src ? (
                  <img
                    src={user.avatar.src}
                    alt=""
                    className="w-10 h-10 rounded-full object-cover"
                  />
                ) : (
                  <span className="text-sm font-medium">
                    {user.first_name?.[0]}
                    {user.last_name?.[0]}
                  </span>
                )}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-medium">
                    {user.first_name} {user.last_name}
                  </span>
                  {user.disabled && (
                    <Badge variant="secondary" className="text-xs">
                      Disabled
                    </Badge>
                  )}
                </div>
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Mail className="h-3 w-3" />
                  {user.email}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3">
              {getRoleDisplay(user)}

              <div className="flex items-center gap-1">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => handleToggleAdmin(user)}
                  title={
                    user.administrator
                      ? "Remove admin privileges"
                      : "Grant admin privileges"
                  }
                >
                  {user.administrator ? (
                    <Shield className="h-4 w-4 text-red-500" />
                  ) : (
                    <ShieldOff className="h-4 w-4" />
                  )}
                </Button>

                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => handleToggleDisabled(user)}
                  title={user.disabled ? "Enable user" : "Disable user"}
                >
                  {user.disabled ? (
                    <UserX className="h-4 w-4 text-orange-500" />
                  ) : (
                    <UserCheck className="h-4 w-4 text-green-500" />
                  )}
                </Button>

                <Button variant="ghost" size="icon" asChild>
                  <Link to={`/sales/${user.id}`} title="Edit user">
                    <Edit className="h-4 w-4" />
                  </Link>
                </Button>
              </div>
            </div>
          </div>
        ))}

        {usersWithRoles?.length === 0 && (
          <div className="p-8 text-center text-muted-foreground">
            No users found. Create your first user to get started.
          </div>
        )}
      </div>

      <div className="mt-6 p-4 bg-muted/50 rounded-lg">
        <h4 className="font-medium mb-2">Role Descriptions</h4>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 text-sm">
          {Object.entries(ROLE_CONFIG).map(([key, config]) => (
            <div key={key} className="flex items-start gap-2">
              <Badge variant="outline" className={config.color}>
                {config.label}
              </Badge>
              <span className="text-muted-foreground">{config.description}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default UserManagementTab;
