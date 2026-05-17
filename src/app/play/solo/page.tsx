import { AppShell } from "@/ui/layout/AppShell";
import { GameStage } from "@/ui/game/GameStage";
import { GameProvider } from "@/state/GameProvider";

/**
 * The /play/solo route. SSRs normally — no `dynamic = "force-dynamic"`, no
 * client-only band-aid. The store starts state: null on both server and
 * client; the lifecycle effect in GameProvider hydrates after mount. Hydration
 * mismatch is impossible by construction (CLAUDE.md INV-4).
 */
export default function PlaySoloPage(): React.ReactNode {
  return (
    <AppShell>
      <GameProvider>
        <GameStage />
      </GameProvider>
    </AppShell>
  );
}
