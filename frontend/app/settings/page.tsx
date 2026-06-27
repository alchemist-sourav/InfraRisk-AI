"use client";

import DashboardShell from "@/components/DashboardShell";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function SettingsPage() {
  return (
    <DashboardShell title="Settings" subtitle="Workspace configuration and product controls">
      <Card>
        <CardHeader>
          <CardTitle>Workspace settings</CardTitle>
          <CardDescription>
            Configure API credentials, notifications, and model-driven dashboard preferences.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-zinc-400">
            This section is ready for team access, environment variables, and admin controls.
          </p>
        </CardContent>
      </Card>
    </DashboardShell>
  );
}
