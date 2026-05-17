import { AppShell } from "@/ui/layout/AppShell";
import { LandingHero } from "@/ui/marketing/LandingHero";

export default function HomePage(): React.ReactNode {
  return (
    <AppShell>
      <LandingHero />
    </AppShell>
  );
}
