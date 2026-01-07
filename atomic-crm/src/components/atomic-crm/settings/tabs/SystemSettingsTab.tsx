import {
  Cog,
  Palette,
  Mail,
  Webhook,
  Bell,
  Shield,
  Database,
  Clock,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

/**
 * System Settings Tab
 *
 * Placeholder for future system configuration options including:
 * - App appearance (logo, theme)
 * - Email settings
 * - Integration settings (n8n webhooks)
 * - Notification preferences
 * - Security settings
 * - Data retention policies
 */
export function SystemSettingsTab() {
  const upcomingFeatures = [
    {
      icon: Palette,
      title: "Appearance",
      description: "Customize app logo, colors, and branding",
      phase: "Phase 10",
    },
    {
      icon: Mail,
      title: "Email Settings",
      description: "Configure SMTP, email templates, and notifications",
      phase: "Phase 7",
    },
    {
      icon: Webhook,
      title: "Integrations",
      description: "Manage n8n webhooks and external service connections",
      phase: "Phase 7",
    },
    {
      icon: Bell,
      title: "Notifications",
      description: "Configure system alerts and user notifications",
      phase: "Phase 7",
    },
    {
      icon: Shield,
      title: "Security",
      description: "Password policies, session settings, and access rules",
      phase: "Phase 9",
    },
    {
      icon: Database,
      title: "Data Management",
      description: "Backup settings and data export options",
      phase: "Phase 8",
    },
    {
      icon: Clock,
      title: "Data Retention",
      description: "Configure automatic cleanup and archival policies",
      phase: "Phase 8",
    },
  ];

  return (
    <div>
      <div className="mb-6">
        <h3 className="text-lg font-medium">System Settings</h3>
        <p className="text-sm text-muted-foreground">
          Configure application settings and integrations
        </p>
      </div>

      <div className="border rounded-lg p-6 mb-6 bg-muted/30">
        <div className="flex items-center gap-3 mb-4">
          <Cog className="h-8 w-8 text-muted-foreground" />
          <div>
            <h4 className="font-medium">System Configuration</h4>
            <p className="text-sm text-muted-foreground">
              System settings will be available in upcoming phases
            </p>
          </div>
        </div>
      </div>

      <h4 className="font-medium mb-4">Planned Features</h4>
      <div className="grid gap-4 md:grid-cols-2">
        {upcomingFeatures.map((feature) => (
          <Card key={feature.title} className="border-dashed">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <feature.icon className="h-5 w-5 text-muted-foreground" />
                  <CardTitle className="text-base">{feature.title}</CardTitle>
                </div>
                <Badge variant="secondary" className="text-xs">
                  {feature.phase}
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                {feature.description}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="mt-8 p-4 bg-blue-50 dark:bg-blue-950 rounded-lg border border-blue-200 dark:border-blue-800">
        <h4 className="font-medium text-blue-900 dark:text-blue-100 mb-2">
          Current System Info
        </h4>
        <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
          <dt className="text-blue-700 dark:text-blue-300">Version:</dt>
          <dd className="text-blue-900 dark:text-blue-100">1.0.0 (MVP)</dd>
          <dt className="text-blue-700 dark:text-blue-300">Environment:</dt>
          <dd className="text-blue-900 dark:text-blue-100">
            {import.meta.env.MODE || "development"}
          </dd>
          <dt className="text-blue-700 dark:text-blue-300">Database:</dt>
          <dd className="text-blue-900 dark:text-blue-100">Supabase Cloud</dd>
          <dt className="text-blue-700 dark:text-blue-300">Auth Provider:</dt>
          <dd className="text-blue-900 dark:text-blue-100">Supabase Auth</dd>
        </dl>
      </div>
    </div>
  );
}

export default SystemSettingsTab;
