import { useState } from "react";
import { useCanAccess, useTranslate } from "ra-core";
import {
  Settings,
  Users,
  Tag,
  FileText,
  Cog,
  ShieldAlert,
  Unlock,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";

import { UserManagementTab } from "./tabs/UserManagementTab";
import { TaxonomyTab } from "./tabs/TaxonomyTab";
import { AuditLogsTab } from "./tabs/AuditLogsTab";
import { SystemSettingsTab } from "./tabs/SystemSettingsTab";
import { UnlockRequestsTab } from "./tabs/UnlockRequestsTab";

/**
 * Admin Settings Page
 *
 * Centralized admin section for managing:
 * - User Management (users and roles)
 * - Taxonomy (branches, professions, statuses)
 * - Audit Logs (system activity tracking)
 * - Unlock Requests (candidate unlock approvals)
 * - System Settings (future app configuration)
 *
 * Only accessible to users with admin role.
 */
export function AdminSettingsPage() {
  const [activeTab, setActiveTab] = useState("users");
  const translate = useTranslate();

  // Check if user has admin access
  const { canAccess, isPending } = useCanAccess({
    resource: "admin_settings",
    action: "list",
  });

  // Show loading state while checking permissions
  if (isPending) {
    return (
      <div className="mt-4">
        <Card>
          <CardHeader>
            <Skeleton className="h-8 w-48" />
          </CardHeader>
          <CardContent>
            <Skeleton className="h-96 w-full" />
          </CardContent>
        </Card>
      </div>
    );
  }

  // Show access denied if not admin
  if (!canAccess) {
    return (
      <div className="mt-4">
        <Card>
          <CardContent className="py-12">
            <div className="flex flex-col items-center justify-center text-center">
              <ShieldAlert className="h-16 w-16 text-destructive mb-4" />
              <h2 className="text-2xl font-semibold mb-2">
                {translate("crm.admin.accessDenied", { _: "Access Denied" })}
              </h2>
              <p className="text-muted-foreground max-w-md">
                {translate("crm.admin.accessDeniedDescription", {
                  _: "You don't have permission to access admin settings. This section is only available to administrators.",
                })}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="mt-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="h-6 w-6" />
            {translate("crm.admin.settings")}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground mb-6">
            {translate("crm.admin.description", {
              _: "Manage users, taxonomy, audit logs, unlock requests, and system configuration.",
            })}
          </p>

          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid w-full grid-cols-5">
              <TabsTrigger value="users" className="flex items-center gap-2">
                <Users className="h-4 w-4" />
                <span className="hidden sm:inline">
                  {translate("crm.admin.tabs.users", { _: "Users" })}
                </span>
              </TabsTrigger>
              <TabsTrigger value="taxonomy" className="flex items-center gap-2">
                <Tag className="h-4 w-4" />
                <span className="hidden sm:inline">
                  {translate("crm.admin.tabs.taxonomy", { _: "Taxonomy" })}
                </span>
              </TabsTrigger>
              <TabsTrigger value="audit" className="flex items-center gap-2">
                <FileText className="h-4 w-4" />
                <span className="hidden sm:inline">
                  {translate("crm.admin.tabs.auditLogs", { _: "Audit Logs" })}
                </span>
              </TabsTrigger>
              <TabsTrigger value="unlocks" className="flex items-center gap-2">
                <Unlock className="h-4 w-4" />
                <span className="hidden sm:inline">
                  {translate("crm.admin.tabs.unlocks", { _: "Unlocks" })}
                </span>
              </TabsTrigger>
              <TabsTrigger value="system" className="flex items-center gap-2">
                <Cog className="h-4 w-4" />
                <span className="hidden sm:inline">
                  {translate("crm.admin.tabs.system", { _: "System" })}
                </span>
              </TabsTrigger>
            </TabsList>

            <TabsContent value="users" className="mt-6">
              <UserManagementTab />
            </TabsContent>

            <TabsContent value="taxonomy" className="mt-6">
              <TaxonomyTab />
            </TabsContent>

            <TabsContent value="audit" className="mt-6">
              <AuditLogsTab />
            </TabsContent>

            <TabsContent value="unlocks" className="mt-6">
              <UnlockRequestsTab />
            </TabsContent>

            <TabsContent value="system" className="mt-6">
              <SystemSettingsTab />
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}

AdminSettingsPage.path = "/admin-settings";

export default AdminSettingsPage;
