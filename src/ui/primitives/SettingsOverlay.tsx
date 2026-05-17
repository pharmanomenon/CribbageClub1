"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useGameStore } from "@/state/useGameStore";
import { usePreferences } from "@/state/usePreferences";
import {
  ALL_FELTS,
  ALL_SKINS,
  type BoardSkin,
  type FeltSkin,
} from "@/lib/board/skins";

interface Props {
  onClose: () => void;
}

type Step =
  | "list"
  | "confirm-reset"
  | "select-board"
  | "select-felt"
  | "select-pacing";

/**
 * Settings modal — full-viewport popup matching the luxury aesthetic of the
 * show overlay. Items list with brass-trimmed walnut rows; tapping an item
 * may step into a sub-flow (e.g., Reset game confirmation, board picker)
 * before closing.
 *
 * Backdrop click closes the modal. Escape key closes as well.
 */
export function SettingsOverlay({ onClose }: Props): React.ReactNode {
  const newGame = useGameStore((s) => s.newGame);
  const hasActiveGame = useGameStore((s) => s.view !== null);
  const pacing = usePreferences((s) => s.pacing);
  const [step, setStep] = useState<Step>("list");

  const onResetConfirm = async () => {
    await newGame();
    onClose();
  };

  return (
    <motion.div
      className="fixed inset-0 z-50 flex items-center justify-center p-5"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.18 }}
      style={{
        backdropFilter: "blur(12px) saturate(0.7) brightness(0.55)",
        WebkitBackdropFilter: "blur(12px) saturate(0.7) brightness(0.55)",
        backgroundColor: "rgba(10, 6, 4, 0.55)",
      }}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: -6 }}
        transition={{ type: "spring", stiffness: 280, damping: 24 }}
        className="surface-walnut inset-brass-frame relative flex w-full max-w-[400px] flex-col gap-4 rounded-3xl px-6 py-6"
        role="dialog"
        aria-modal="true"
        aria-label="Settings"
      >
        {/* Header — micro title + close. */}
        <div className="relative flex items-center justify-between">
          <span className="type-micro text-[rgba(245,217,138,0.84)]">
            Settings
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="grid size-7 place-items-center rounded-full text-[var(--ink-dim)] transition-colors hover:bg-black/30 hover:text-[var(--ink)]"
            style={{ fontSize: 18, lineHeight: 1 }}
          >
            ×
          </button>
        </div>

        <AnimatePresence mode="wait" initial={false}>
          {step === "list" ? (
            <motion.ul
              key="list"
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -8 }}
              transition={{ duration: 0.18 }}
              className="flex flex-col gap-2"
            >
              <SettingsItem
                label="Board"
                description="Walnut, leather, felt…"
                onClick={() => setStep("select-board")}
              />
              <SettingsItem
                label="Felt"
                description="Green, blue, black, red"
                onClick={() => setStep("select-felt")}
              />
              <SettingsItem
                label="Animation pace"
                description={
                  pacing === "instant"
                    ? "Instant — skip animations"
                    : "Smooth — fade, slide, flip"
                }
                onClick={() => setStep("select-pacing")}
              />
              <SettingsItem
                label="Reset game"
                description={
                  hasActiveGame
                    ? "Start a fresh hand vs Brass"
                    : "No game in progress"
                }
                onClick={
                  hasActiveGame ? () => setStep("confirm-reset") : undefined
                }
                disabled={!hasActiveGame}
              />
              <SettingsItem
                label="How to play"
                description="Coming soon"
                disabled
              />
              <SettingsItem label="About" description="Coming soon" disabled />
            </motion.ul>
          ) : step === "confirm-reset" ? (
            <motion.div
              key="confirm-reset"
              initial={{ opacity: 0, x: 8 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 8 }}
              transition={{ duration: 0.18 }}
              className="flex flex-col items-center gap-3 py-3"
            >
              <p className="type-prompt text-engraved-light text-center text-[var(--ink)]">
                Reset the game?
              </p>
              <p className="max-w-[280px] text-center text-[13px] leading-snug text-[var(--ink-dim)]">
                This will start a fresh hand against Brass. Your current
                progress will be discarded.
              </p>
              <div className="mt-2 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setStep("list")}
                  className="surface-walnut inset-brass-edge type-action rounded-full px-5 py-2.5 text-[var(--ink-dim)] transition-transform hover:text-[var(--ink)] active:scale-95"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={onResetConfirm}
                  data-idle-hint="true"
                  autoFocus
                  className="surface-brass brass-lit-edge elevation-mid glow-warm type-action rounded-full px-5 py-2.5 text-[#1a0f08] text-engraved transition-transform active:scale-95"
                >
                  Reset
                </button>
              </div>
            </motion.div>
          ) : step === "select-board" ? (
            <BoardSelector key="select-board" onBack={() => setStep("list")} />
          ) : step === "select-felt" ? (
            <FeltSelector key="select-felt" onBack={() => setStep("list")} />
          ) : (
            <PacingSelector key="select-pacing" onBack={() => setStep("list")} />
          )}
        </AnimatePresence>
      </motion.div>
    </motion.div>
  );
}

function BoardSelector({ onBack }: { onBack: () => void }): React.ReactNode {
  const currentId = usePreferences((s) => s.boardSkinId);
  const setBoardSkin = usePreferences((s) => s.setBoardSkin);
  return (
    <motion.div
      initial={{ opacity: 0, x: 8 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 8 }}
      transition={{ duration: 0.18 }}
      className="flex flex-col gap-3"
    >
      <p className="type-micro text-center text-[var(--ink-faint)]">
        Choose a board
      </p>
      <div className="grid grid-cols-2 gap-2.5">
        {ALL_SKINS.map((skin) => (
          <SkinTile
            key={skin.id}
            skin={skin}
            selected={skin.id === currentId}
            onPick={() => setBoardSkin(skin.id)}
          />
        ))}
      </div>
      <div className="mt-1 flex justify-center">
        <button
          type="button"
          onClick={onBack}
          className="surface-walnut inset-brass-edge type-action rounded-full px-5 py-2.5 text-[var(--ink-dim)] transition-transform hover:text-[var(--ink)] active:scale-95"
        >
          Done
        </button>
      </div>
    </motion.div>
  );
}

function FeltSelector({ onBack }: { onBack: () => void }): React.ReactNode {
  const currentId = usePreferences((s) => s.feltSkinId);
  const setFelt = usePreferences((s) => s.setFelt);
  return (
    <motion.div
      initial={{ opacity: 0, x: 8 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 8 }}
      transition={{ duration: 0.18 }}
      className="flex flex-col gap-3"
    >
      <p className="type-micro text-center text-[var(--ink-faint)]">
        Choose a felt
      </p>
      <div className="grid grid-cols-2 gap-2.5">
        {ALL_FELTS.map((felt) => (
          <FeltTile
            key={felt.id}
            felt={felt}
            selected={felt.id === currentId}
            onPick={() => setFelt(felt.id)}
          />
        ))}
      </div>
      <div className="mt-1 flex justify-center">
        <button
          type="button"
          onClick={onBack}
          className="surface-walnut inset-brass-edge type-action rounded-full px-5 py-2.5 text-[var(--ink-dim)] transition-transform hover:text-[var(--ink)] active:scale-95"
        >
          Done
        </button>
      </div>
    </motion.div>
  );
}

function FeltTile({
  felt,
  selected,
  onPick,
}: {
  felt: FeltSkin;
  selected: boolean;
  onPick: () => void;
}): React.ReactNode {
  return (
    <button
      type="button"
      onClick={onPick}
      aria-pressed={selected}
      className={`group flex flex-col gap-1.5 rounded-xl p-2 text-left transition-all ${
        selected
          ? "surface-walnut inset-brass-edge"
          : "hover:-translate-y-px active:scale-[0.99]"
      }`}
      style={
        selected
          ? { boxShadow: "0 0 0 2px var(--brass-hi), 0 4px 12px rgba(0,0,0,0.4)" }
          : undefined
      }
    >
      <div
        aria-hidden
        className="relative h-14 w-full overflow-hidden rounded-md"
        style={{
          background: `linear-gradient(180deg, ${felt.felt.topHex} 0%, ${felt.felt.midHex} 55%, ${felt.felt.bottomHex} 100%)`,
          boxShadow:
            "inset 0 1px 0 rgba(245,217,138,0.18), inset 0 0 0 1px rgba(10,6,4,0.55)",
        }}
      >
        <div
          className="absolute inset-0"
          style={{
            backgroundImage: `url("${felt.texture.src}")`,
            backgroundSize: "cover",
            backgroundPosition: "center",
            mixBlendMode: felt.texture.blendMode ?? "normal",
            opacity: felt.texture.opacity ?? 1,
          }}
        />
        {felt.lighting ? (
          <div
            className="absolute inset-0"
            style={{
              background: `radial-gradient(ellipse at 30% 0%, ${felt.lighting.highlightHex} 0%, transparent 60%), radial-gradient(ellipse at 70% 100%, ${felt.lighting.shadowHex} 0%, transparent 65%)`,
              mixBlendMode: "soft-light",
            }}
          />
        ) : null}
      </div>
      <div className="flex flex-col gap-0.5 px-0.5">
        <span
          className="text-[var(--ink)]"
          style={{
            fontFamily: "var(--font-display)",
            fontWeight: 600,
            fontSize: 13,
            letterSpacing: "0.01em",
          }}
        >
          {felt.name}
        </span>
        <span className="text-[10px] leading-tight text-[var(--ink-faint)]">
          {felt.blurb}
        </span>
      </div>
    </button>
  );
}

function SkinTile({
  skin,
  selected,
  onPick,
}: {
  skin: BoardSkin;
  selected: boolean;
  onPick: () => void;
}): React.ReactNode {
  return (
    <button
      type="button"
      onClick={onPick}
      aria-pressed={selected}
      className={`group flex flex-col gap-1.5 rounded-xl p-2 text-left transition-all ${
        selected
          ? "surface-walnut inset-brass-edge"
          : "hover:-translate-y-px active:scale-[0.99]"
      }`}
      style={
        selected
          ? { boxShadow: "0 0 0 2px var(--brass-hi), 0 4px 12px rgba(0,0,0,0.4)" }
          : undefined
      }
    >
      <div
        aria-hidden
        className="relative h-14 w-full overflow-hidden rounded-md"
        style={{
          background: `linear-gradient(180deg, ${skin.well.topHex} 0%, ${skin.well.midHex} 55%, ${skin.well.bottomHex} 100%)`,
          boxShadow:
            "inset 0 1px 0 rgba(245,217,138,0.18), inset 0 0 0 1px rgba(10,6,4,0.55)",
        }}
      >
        {skin.texture ? (
          <div
            className="absolute inset-0"
            style={{
              backgroundImage: `url(${skin.texture.src})`,
              backgroundSize: "cover",
              backgroundPosition: "center",
              mixBlendMode: skin.texture.blendMode ?? "multiply",
              opacity: skin.texture.opacity ?? 1,
            }}
          />
        ) : null}
        {skin.lighting ? (
          <div
            className="absolute inset-0"
            style={{
              background: `radial-gradient(ellipse at 30% 0%, ${skin.lighting.highlightHex} 0%, transparent 60%), radial-gradient(ellipse at 70% 100%, ${skin.lighting.shadowHex} 0%, transparent 65%)`,
              mixBlendMode: "soft-light",
            }}
          />
        ) : null}
        {/* Two thin red/blue stripes to preview lane tints in context. */}
        <div
          className="absolute left-2 right-2 top-[34%] h-[6px] rounded-full"
          style={{ background: skin.laneTints.upperHex }}
        />
        <div
          className="absolute left-2 right-2 top-[58%] h-[6px] rounded-full"
          style={{ background: skin.laneTints.lowerHex }}
        />
      </div>
      <div className="flex flex-col gap-0.5 px-0.5">
        <span
          className="text-[var(--ink)]"
          style={{
            fontFamily: "var(--font-display)",
            fontWeight: 600,
            fontSize: 13,
            letterSpacing: "0.01em",
          }}
        >
          {skin.name}
        </span>
        <span className="text-[10px] leading-tight text-[var(--ink-faint)]">
          {skin.blurb}
        </span>
      </div>
    </button>
  );
}

function PacingSelector({ onBack }: { onBack: () => void }): React.ReactNode {
  const pacing = usePreferences((s) => s.pacing);
  const setPacing = usePreferences((s) => s.setPacing);
  return (
    <motion.div
      initial={{ opacity: 0, x: 8 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 8 }}
      transition={{ duration: 0.18 }}
      className="flex flex-col gap-3"
    >
      <p className="type-micro text-center text-[var(--ink-faint)]">
        Animation pace
      </p>
      <div className="flex flex-col gap-2">
        <PacingTile
          label="Smooth"
          description="Fade, slide, flip, pulse, count-up"
          selected={pacing === "smooth"}
          onPick={() => setPacing("smooth")}
        />
        <PacingTile
          label="Instant"
          description="Skip animations — fastest play"
          selected={pacing === "instant"}
          onPick={() => setPacing("instant")}
        />
      </div>
      <div className="mt-1 flex justify-center">
        <button
          type="button"
          onClick={onBack}
          className="surface-walnut inset-brass-edge type-action rounded-full px-5 py-2.5 text-[var(--ink-dim)] transition-transform hover:text-[var(--ink)] active:scale-95"
        >
          Done
        </button>
      </div>
    </motion.div>
  );
}

function PacingTile({
  label,
  description,
  selected,
  onPick,
}: {
  label: string;
  description: string;
  selected: boolean;
  onPick: () => void;
}): React.ReactNode {
  return (
    <button
      type="button"
      onClick={onPick}
      aria-pressed={selected}
      className={`surface-walnut inset-brass-edge flex items-center justify-between gap-3 rounded-xl px-4 py-3 text-left transition-all ${
        selected ? "" : "hover:-translate-y-px active:scale-[0.99]"
      }`}
      style={
        selected
          ? { boxShadow: "0 0 0 2px var(--brass-hi), 0 4px 12px rgba(0,0,0,0.4)" }
          : undefined
      }
    >
      <div className="flex flex-col gap-0.5">
        <span
          className="text-[var(--ink)]"
          style={{
            fontFamily: "var(--font-display)",
            fontWeight: 600,
            fontSize: 15,
            letterSpacing: "0.01em",
          }}
        >
          {label}
        </span>
        <span className="text-[11px] text-[var(--ink-faint)]">{description}</span>
      </div>
      {selected ? (
        <span
          aria-hidden
          className="text-lg leading-none text-[var(--brass-hi)]"
          style={{ textShadow: "0 0 6px rgba(245,217,138,0.6)" }}
        >
          ✓
        </span>
      ) : null}
    </button>
  );
}

function SettingsItem({
  label,
  description,
  onClick,
  disabled = false,
}: {
  label: string;
  description: string;
  onClick?: () => void;
  disabled?: boolean;
}): React.ReactNode {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`group surface-walnut inset-brass-edge flex w-full items-center justify-between rounded-xl px-4 py-3 text-left transition-all ${
        disabled
          ? "opacity-45"
          : "hover:-translate-y-px hover:brightness-110 active:translate-y-0 active:scale-[0.99]"
      }`}
    >
      <div className="flex flex-col gap-0.5">
        <span
          className="text-[var(--ink)]"
          style={{
            fontFamily: "var(--font-display)",
            fontWeight: 600,
            fontSize: 16,
            letterSpacing: "0.01em",
          }}
        >
          {label}
        </span>
        <span className="text-[11px] text-[var(--ink-faint)]">{description}</span>
      </div>
      {!disabled ? (
        <span
          className="text-lg leading-none text-[var(--brass-hi)] opacity-70 transition-transform group-hover:translate-x-0.5"
          aria-hidden
        >
          ›
        </span>
      ) : null}
    </button>
  );
}
