import { AppShell } from "@/ui/layout/AppShell";
import { DashboardPreview } from "@/ui/marketing/DashboardPreview";

export default function DashboardPage(): React.ReactNode {
  return (
    <AppShell>
      <DashboardPreview />
    </AppShell>
  );
}
