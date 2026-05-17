# POLISH.md — Layout Architecture & Visual Material Spec

The layout, visual, and motion spec for the CribbageClub rebuild.

Read `README.md` for the product and architecture, and `CLAUDE.md` for the
engineering invariants. This file is the **visual + layout contract**: build
the UI to it. Where this file and `CLAUDE.md` both touch a topic (motion
library scope, component size, layout grid), they agree by design —
`CLAUDE.md` states the rule, this file states the visual application.

**Guiding principles.** Read these first.

1. **Playability beats visuals.** Never shrink to illegible text, never
   remove information, never sacrifice a tap target.
2. **Stability beats density.** The felt panel's footprint never changes
   between phases. Composition is *prescribed*, not invented per phase.
3. **One luxury tabletop, not stacked mobile widgets.** The screen reads as
   a single physical object, never as independent floating cards.
4. **Restrained premium.** Handcrafted, warm, tactile — never flashy, never
   glossy, never arcade. The target is *"a handcrafted luxury cribbage set
   digitally brought to life,"* not *"a responsive card-game app with luxury
   textures."*

---

## 1. Visual north star

**Aesthetic reference.** A handcrafted walnut cribbage board, brass score
rails with engraved nameplates, a green felt play area with brass corner
ornaments and an oval brass pile-total plaque, ivory cards with subtle paper
grain laid in a slight fan, italic serif typography for the turn label, soft
overhead lighting tinted brass, a darker vignette in the corners. Dark
academia × premium board-game packaging × antique casino.

### Palette

| Token | Hex | Use |
| --- | --- | --- |
| Walnut warm | `#5a3220` | Top of the wood plate (lit edge) |
| Walnut mid | `#3d1f12` | Middle of the wood plate |
| Walnut deep | `#2a1408` | Bottom of the wood plate / page base |
| Walnut shadow | `#150a04` | Deepest grain shadow |
| Felt bright | `#2c4f33` | Felt highlight under directional light |
| Felt | `#1f3a26` | Felt base colour |
| Felt deep | `#14271a` | Felt shadow toward edges |
| Felt shadow | `#0a160e` | Felt vignette deepest tone |
| Brass hi | `#f5d98a` | Brass highlight (top of frames, rim of pegs) |
| Brass | `#d4b06a` | Brass mid (rails, plaques) |
| Brass mid | `#b8862b` | Brass lower stop |
| Brass deep | `#8a6a2a` | Brass darkest stop (engraved well) |
| Brass shadow | `#4a3a18` | Brass shadow line |
| Paper | `#f8efd8` | Card face base |
| Paper edge | `#c4b48a` | Card inner brass-tinted ring |
| Paper shadow | `#6b5a3a` | Card shadow tone |
| Chip red | `#c8323d` | Opponent avatar chip, opponent peg base |
| Chip blue | `#2b5db8` | Viewer avatar chip, viewer peg base |
| Ink | `#f5ead3` | Body text on dark surfaces |
| Ink dim | `#c9b893` | Secondary text |
| Ink faint | `#8a7a5c` | Tertiary / micro-label text |

### Lighting model

- **Overhead spotlight** tinted brass (`rgba(245, 217, 138, 0.07)`) at the
  top centre of the viewport — radial gradient on the body.
- **Warm rim light** from below (`rgba(106, 58, 36, 0.35)`) — second
  radial gradient on the body.
- **Directional grain light** from the upper-left, applied on each
  `.surface-walnut` panel (radial brass tint at `25% -10%`).
- **Corner vignette** — a fixed `body::before` gradient darkening the
  outermost 15% of the viewport.

### What to avoid

- Slot-machine energy, fake gambling cues, neon glow, confetti storms.
- Cartoon vector styling, generic mobile-app SaaS cards, photo-realistic 3D.
- Cyberpunk gradients, hot-pink accents, sci-fi typography.
- Asset-heavy texture maps beyond the small curated set under
  `/public/textures/` (3 board-skin textures for the peg-track well +
  4 felt-color textures for the play surface + outer-frame medium walnut).
  Brass surfaces stayed procedural for typography legibility — see §5.
  All other surfaces also use procedural inline SVG noise.

---

## 2. Single-viewport in-game layout

The in-game screen (`/play/solo` and `/games/[gameId]`) follows a **strict
single-viewport layout**. Both players share **one** physical cribbage
board — never render two separate boards.

Outer page column: `flex flex-col min-h-dvh`. Use `100dvh` (or `100svh`
where address-bar-immune layout is needed) — **never `100vh`** — so the
mobile address-bar collapse does not shift the layout.

```text
┌─────────────────────────────────────┐  ~32 px   Header strip
│ ● PEGGING                Hand 1 ·…  │          (PhaseChip + meta line)
├─────────────────────────────────────┤
│                                     │
│            CRIBBAGE BOARD           │ ~240 px   Score rails + serpentine peg track
│                                     │          + brass corner ornaments
├─────────────────────────────────────┤
│ ┌─────────────────────────────────┐ │
│ │  FELT PANEL                     │ │ flex-1   The play zone (the grid)
│ │  min-h 420, max-h 640 capped    │ │
│ │  (Stage / Hand / Action grid)   │ │
│ └─────────────────────────────────┘ │
│                                     │
│      …warm walnut tabletop…         │          Below the cap on tall screens:
│                                     │          body wood-grain fills the rest
└─────────────────────────────────────┘
```

The three page rows: **Header** (~32 px), **CribbageBoard** (intrinsic ~240
px), **Felt panel** (`flex-1`, clamped). Nothing else lives at the page
level. The Felt's internal grid is the architectural backbone — described in
§3.

`GameStage` owns this composition and stays **thin**: it renders the header,
the board, and the felt frame (with brass corner scrolls, the felt surface,
and the shared `SurfaceHeader`). It then mounts the active surface
**inside** the felt via `SurfaceLayout`. It does not own derived state and
does not prop-drill a controller (`CLAUDE.md` INV-6).

---

## 3. The felt grid — the architectural backbone

The felt is reified as a single shared layout primitive (`SurfaceLayout`)
with a fixed three-zone CSS grid. **Every game phase composes through this
primitive.** This is `CLAUDE.md` INV-11 made concrete.

```text
┌──────────────────────────────────────────────┐
│  SurfaceHeader  (auto ~40 px)                │ ← italic Playfair turn label
├──────────────────────────────────────────────┤
│                                              │
│  STAGE  (1fr, min-h 180 px, overflow ↯)     │ ← per-phase content + overlays
│  - relative positioning context              │   centered vertically by default
│  - in-Stage overlays scope to THIS region    │
│                                              │
├── 1 px wood-divider ─────────────────────────┤
│  HAND   (96 px reserved on every phase)      │ ← HandRow or empty
├── 1 px wood-divider ─────────────────────────┤
│  ACTION (60 px, right-aligned only)          │ ←                  [ActionButton]
└──────────────────────────────────────────────┘
```

### `SurfaceLayout` props (the only API surfaces use)

```ts
<SurfaceLayout
  stage={<StageContent />}     // required
  hand={<HandRow .../> | null} // null on phases without a viewer hand
  action={<ActionButton />}    // required
/>
```

### Zone specifications

- **SurfaceHeader** — `auto` height (~40 px including a 1-px brass divider).
  Italic Playfair text flanked by two brass-tinted arrow flourishes. Reads
  `selectTurnLabel(view)`; never duplicated inside a surface.

- **Stage** — `1fr` with `min-h: 180 px`. Layout: `relative flex
  items-center justify-center overflow-hidden`. The **only** zone whose
  content varies per phase. Surfaces center their content vertically here;
  the centering avoids the "content clustered at top, void below" anti-pattern.

- **Hand** — exactly `96 px`. Layout: `flex items-end justify-center`.
  Renders the `HandRow` primitive when one is passed; otherwise empty. The
  slot is **always reserved** (INV-13) so the composition never shifts
  between phases. A 1 px walnut/brass `wood-divider` rule sits above it.

- **Action** — exactly `60 px`, **right-aligned only**. Layout: `flex
  items-center justify-end px-4 pb-2 pt-1`, with a 1 px `wood-divider` rule
  above. The surface's action button (`Discard`, `Say go`, `Cut the deck`,
  `Count`, `Next hand`, `New game`, or a disabled `… thinking`) is the only
  thing in the zone. **Meta UI (settings, profile, sign-in) lives in the
  `AppShell` top nav**, not in the Action zone — there is no left slot.

### The felt outer frame (rendered by `GameStage`, not by `SurfaceLayout`)

- The felt is `flex-1 min-h-[420px] max-h-[min(640px,calc(100dvh-280px))]`
  with `display: flex; flex-direction: column`.
- The page-column parent carries `min-h-dvh` so the felt's `flex-1` has a
  real height to expand against.
- Layered shadow recipe: outer drop + inner brass inlay + inner vignette.
  See §5 for the exact `box-shadow` recipe (`.inset-brass-frame` heavy
  variant).
- Four `BoardCornerScroll` SVGs at `absolute {top|bottom}-2 {left|right}-2
  size-7 opacity-95` (each rotated 0/90/180/270 to point inward).
- `SurfaceHeader` sits at the top of the felt's flex column.
- `SurfaceLayout` (returned by `pickSurface(view.phase)`) fills the
  remaining `flex-1 min-h-0` space below.

---

## 4. The board panel

The cribbage board reads as a **physical object** on a tabletop. CSS-driven
(no WebGL), with stacked light/shadow layers and inline SVG ornaments.

### 4.1 Component split

- **`lib/board/geometry.ts`** — **pure, no JSX**: `scoreToXY(score, lane)`
  and geometry constants. Unit-tested (`CLAUDE.md` §6.4).
- **`CribbageBoard.tsx`** — the walnut plate, the routed double-brass frame,
  the brass score rails at the top, and the inset peg-track well.
- **`BoardChannel.tsx`** — the routed grooves (per-lane red/blue tint) and
  the 120 × 2 drilled holes. **Memoized; takes no game state.**
- **`BoardOrnaments.tsx`** — the start diamond, the brass finish disc, the
  inter-row separator rails, the engraved `START` / `FINISH` ribbons.
- **`BoardPegs.tsx`** — the four `<Peg>`s (back + front per seat). The
  **only** board part that takes scores.
- **`Peg.tsx`** — one peg: glossy radial-gradient dome with under-shadow
  ellipse and brass rim. CSS-transform positioned (INV-8).
- **`ScoreRail.tsx`** — brass nameplate with chip avatar, dealer crown,
  pulsing turn-dot, engraved typography.

### 4.2 The serpentine

- Score `0` — start gate, just before the first scoring hole.
- Scores `1–120` — 120 holes in a 3-row serpentine (or 4-row 30s; the
  geometry function chooses), even rows left→right, odd rows right→left.
- Score `121` — the brass finish disc.

Both players share the board; each row carries two parallel sub-lanes
(red-tinted = opponent, blue-tinted = viewer). The lane positions
**swap on the middle row** so each player's track traces a continuous S
through the three rows: e.g. opponent goes top → bottom → top while
viewer mirrors with bottom → top → bottom. The engine-level convention
(lane 0 = opponent, lane 1 = viewer) is unchanged; only the rendered
y-position of lane 1 flips on row 1, courtesy of `rowCenter` in
`geometry.ts`.

The colored lane stripes behind each row are rendered by `BoardChannel.tsx`
using `laneStripe(row, lane)` (also exported from `lib/board/geometry.ts`)
— it returns `{ x, y, width, height }` derived from the same `rowCenter`
that places the holes. This guarantees the stripes and holes stay aligned
even after geometry tweaks (including the row-1 swap above).

### 4.3 Front / back peg behaviour

This is the cribbage convention made faithful:

- Front peg renders at `scores[seat]` from `ViewerState`.
- Back peg renders at `previousScores[seat]` from `ViewerState`.
- When a seat scores, `bumpScore` snapshots their prior total into
  `previousScores`; the back peg therefore stays put marking the previous
  position, and on the next score the back peg leapfrogs over the front
  peg to the new total.
- Peg position is a plain **CSS `transform: translate(...)`** with a
  `transition: transform 500ms cubic-bezier(...)`. The score → coordinate
  math is pure and unit-tested. **Never animate the peg via a motion library
  on SVG** (INV-8 — the structural fix for the "pegs at origin" bug).

### 4.4 Peg visual

- Radial gradient per variant (`viewer`, `opponent`, `viewerTrail`,
  `opponentTrail`) with a brass / red / muted-brass / muted-red stop set.
- Crown highlight: small white ellipse offset up-left.
- Under-peg shadow: black ellipse offset down, opacity ~0.85 for front pegs
  / ~0.45 for back (trail) pegs.
- Trail pegs render at 0.62 opacity overall.

### 4.5 Score rails

- Brass plaque (`.surface-brass` + `.inset-brass-edge`).
- Avatar chip: 32-px circle, strong fill (chip-red or chip-blue), inset
  shadow, brass ring, white initial letter (`Y` / `B`).
- Player label: Playfair, engraved-text shadow.
- Dealer crown: tiny inline-SVG crown next to the label when the seat is
  the dealer.
- Turn dot: 6-px brass dot at the right of the label, with `data-turn-active`
  pulse keyframe when it's that seat's turn.
- Score numeral: sits in an **etched score window** — a small dark
  recess milled into the brass plaque (rounded-md, dark gradient fill +
  inset top-shadow as the recess wall + 1px brass-tinted bottom
  highlight as the well's lower lip + 1px dark inset border as the
  carved edge). Numeral inside is Cormorant `24px font-bold text-[var(--ink)]`
  with `.text-engraved-light` shadow — reads as cream stamped into the
  recess. The `/121` micro-suffix sits **outside** the window to its
  right, kept small and dark on the surrounding bright brass.

### 4.6 Board chrome — brass language

The board's outer routed brass frame and the felt's outer brass inlay share
the same colour stops (`Brass hi #f5d98a → Brass #d4b06a → Brass deep #8a6a2a`).
This makes the board and felt read as members of one inlaid family rather
than two unrelated panels.

---

## 5. Material / texture language

All material textures are **inline SVG `feTurbulence` data URIs** in the
global stylesheet. No external image assets. No asset pipeline. Procedural,
offline-safe, premium-enough.

### Surface utilities (defined once in `globals.css`, used everywhere)

- **`.surface-walnut`** — layered wood-grain (procedural — used by every
  walnut surface **except** the in-game outer plate):
  - Inline SVG noise (fractal turbulence, base frequency ~0.78).
  - Repeating linear-gradient at 2° to suggest grain stripes.
  - Radial brass-tinted highlight at `25% -10%`.
  - Base linear gradient `#5a3220 → #3d1f12 → #2a1408`.

- **`.surface-walnut-frame`** — photographic-grain variant scoped to the
  in-game outer plate only (`GameStage`'s unified walnut frame; not used
  by overlays, the dashboard, or smaller plaques — they keep
  `.surface-walnut`). Layered top to bottom:
  - Single-source light gradient + warm bloom radial (same overhead lamp
    recipe as `.surface-walnut`).
  - Photographic walnut grain from `/textures/medium walnut wood_outer frame.png`,
    rendered at `background-blend-mode: normal` so the photo's true
    honey-amber tone drives the visual. (Previously `multiply`, which
    darkened the lighter medium-walnut texture against the dark base
    gradient.)
  - **Soft warm-tan wash** at the top of the stack
    (`rgba(220, 180, 130, 0.14)`) — softens the photo's contrast and
    dramatic grain. Tune alpha up/down for more/less softening.
  - Base linear gradient `--walnut-warm → --walnut-mid → --walnut-deep`
    as a backstop for any transparent edges in the PNG.

- **`.surface-felt`** — felt fuzz (procedural — used by the in-game play
  surface AND the ShowReviewOverlay score-breakdown mini-panel):
  - Inline SVG noise (fractal turbulence, base frequency ~1.4).
  - Radial brass-tinted lift at `50% 30%`.
  - Radial shadow at `50% 110%`.
  - Base linear gradient `#2c4f33 → #1f3a26 → #14271a`.

- **`.surface-brass`** — stylized game-UI metal, fully procedural (the
  earlier photographic brushed-brass texture was dropped because it read
  as "gold-painted wood" and competed with the typography it carries —
  player names, score numerals, button labels, the pile-total numeral).
  Layered top to bottom:
  - Top-edge highlight band (soft horizontal, alpha ~0.32, covers the top
    22%) — implies overhead light catching a curved edge.
  - Subtle radial bloom near upper-center (alpha ~0.10) — hints at convex
    surface without flashing.
  - Bottom-edge soft shadow (covers the bottom 22%, alpha ~0.22) — thin
    darker band suggesting a rolled edge / soft ambient occlusion.
  - Very faint brushed micro-noise — anisotropic (`baseFrequency='0.04 1.4'`,
    1 octave so no scratchy speckle), **7% alpha** — within the ≤10% noise
    budget. Reads as material micro-grain, not as scratches.
  - 4-stop antique brass base
    `--brass-hi → --brass → --brass-mid → --brass-deep`. Drops
    `--brass-shadow` from the bottom (it was contributing the muddy-brown
    cast).
  Used by score-rail plaques, ActionButton, SettingsButton, PhaseChip, the
  pile-total brass oval, and every other brass surface.

- **`.surface-brass-dark`** — tarnished variant for chip avatars (the
  "B" / "Y" initials on score rails). Same clean procedural philosophy
  as `.surface-brass` against a darker palette:
  - Softer top highlight (alpha ~0.18) — darker surface catches less light.
  - Subtle radial bloom (alpha ~0.07).
  - Slightly heavier bottom shadow (alpha ~0.30).
  - Same low-noise micro-grain, tuned darker.
  - 3-stop tarnished base
    `--brass-mid → --brass-deep → --brass-shadow` — the darker bottom is
    intentional for the tarnished look.

- **`.surface-brass-dark`** — tarnished brass for chips and secondary plaques:
  - Same brushed noise.
  - Vertical linear gradient `#b8862b → #8a6a2a → #4a3a18`.

### Frame & edge recipes

- **`.inset-brass-frame`** (heavy — the felt's outer routed inlay):

  ```css
  box-shadow:
    inset 0 1px 0 rgba(245,217,138,0.18),
    inset 0 0 0 1px rgba(245,217,138,0.55),
    inset 0 0 0 2px rgba(10,6,4,0.85),
    inset 0 0 0 4px rgba(212,176,106,0.6),
    inset 0 0 0 5px rgba(10,6,4,0.4),
    inset 0 -28px 56px -16px rgba(0,0,0,0.65),
    0 10px 28px -8px rgba(0,0,0,0.7);
  ```

- **`.inset-brass-edge`** (lighter — chips, buttons, mini plaques):

  ```css
  box-shadow:
    0 0 0 1px rgba(245,217,138,0.5),
    inset 0 1px 0 rgba(245,217,138,0.35),
    inset 0 -1px 0 rgba(0,0,0,0.45);
  ```

### Text recipes

- **`.text-engraved`** — for dark text on brass:

  ```css
  text-shadow:
    0 1px 0 rgba(245,217,138,0.25),
    0 -1px 0 rgba(0,0,0,0.55);
  ```

- **`.text-engraved-light`** — for light text on dark plaques:

  ```css
  text-shadow:
    0 1px 0 rgba(0,0,0,0.6),
    0 -1px 0 rgba(245,217,138,0.12);
  ```

- **`.text-raised-wood`** — stronger embossed recipe for small uppercase
  chrome sitting directly on a wood surface (used by the HeaderStrip's
  `HAND N · VS BRASS` walnut pill). Combines a hard 1.5 px dark drop (the
  letter casts a shadow below itself), a 2 px soft dark blur (ambient
  occlusion under the raised edge), and a 0.5 px warm top highlight
  (overhead light catching the lifted top). Letters appear to physically
  rise off the wood — noticeably more dimensional than `.text-engraved-light`:

  ```css
  text-shadow:
    0 1.5px 0 rgba(0, 0, 0, 0.65),
    0 2px 2px rgba(0, 0, 0, 0.45),
    0 -0.5px 0 rgba(255, 235, 200, 0.28);
  ```

### Tabletop shadow recipe (for cards and buttons)

```css
box-shadow:
  inset 0 1px 0 rgba(255,255,255,0.05),
  0 2px 0 rgba(0,0,0,0.4),
  0 8px 16px -4px rgba(0,0,0,0.55);
```

The lifted variant (selected card, hovered button) doubles the bottom
shadow and adds a brass ember-glow halo for cards.

---

## 6. Typography

- **Display face:** a serif (Playfair Display is the canonical reference) —
  used for headlines, turn-label italics, pile-total numerals, win
  headlines, score numerals.
- **Sans face:** a clean grotesque (Inter is the canonical reference) — used
  for body, micro-labels, button text.

### Hierarchy

- **SurfaceHeader turn label** — italic Playfair, `text-base font-semibold
  text-[#f5ead3]`, with a subtle `text-shadow`.
- **Surface prompts** — italic Playfair, `text-base text-[#f5ead3]`, with
  emphasised non-italic spans for the key noun ("2 cards").
- **Pile-total numeral** — Playfair `text-3xl font-bold text-[#1a0f08]
  text-engraved`, `font-variant-numeric: lining-nums`.
- **Score numerals on rails** — Playfair `text-lg font-bold text-[#1a0f08]
  text-engraved`.
- **Win headline** — Playfair `text-4xl font-bold italic text-[#f5ead3]` with
  a stronger text-shadow and a brass underline ornament.
- **Micro-labels** (`STARTER`, `PILE TOTAL`, `LAST`, `GAME OVER`,
  `NO CARDS YET`, `YOUR CRIB`, `TAP TWO CARDS`, etc.) — Inter
  `text-[10px] uppercase tracking-[0.22em…0.36em]`, brass-tinted (`rgba(245,
  217, 138, 0.78)`). The `.type-micro` and `.type-micro-sm` utility classes
  carry a **universal soft dark halo** (`text-shadow: 0 0 4px rgba(0,0,0,0.55), 0 1px 1.5px rgba(0,0,0,0.70)`)
  so every micro-label is readable on any tabletop surface — felt of any
  color, or the walnut plate. The halo is **auto-disabled** when a
  micro-label sits inside a brass plaque (`.surface-brass` or
  `.surface-brass-dark` parent) via a CSS descendant override — on bright
  brass the dark halo around dark text reads as blurry. So `PILE TOTAL`
  on the pegging oval and similar brass-resident labels stay crisp.

### Italic discipline

Italic Playfair is reserved for headlines (SurfaceHeader, surface prompts,
win headline). Italic on micro-labels reads as "broken italic" — don't do it.

---

## 7. Card system

### Card face (`PlayingCard`)

- Base: `#f8efd8` ivory.
- **Paper-grain noise** overlay via inline SVG `feTurbulence` data URI at
  ~55% strength (multiplied) — gives the card a printed-stock feel without
  becoming gritty.
- **Brass inner edge ring** — `box-shadow: inset 0 0 0 1px
  rgba(196,180,138,0.55)` so the card reads as machine-finished.
- **Tabletop shadow** (see §5) — three-layer drop so the card sits visibly
  above the felt.
- Suit glyphs (♣ ♦ ♥ ♠) — `text-lg` centre, Playfair rank in the top-left
  corner and rotated copy in the bottom-right, red on `#a8233b`, black on
  `#15110d`. Subtle white text-shadow on the corner ranks for printed feel.

### Card states

- **Default** — sits at rest, full shadow.
- **Hover** (when interactive) — `-translate-y-1`, shadow grows.
- **Selected** — `-translate-y-3`, brass ring (`ring-2 ring-[#f5d98a]`),
  ember-glow halo (`shadow-[0_14px_28px_-4px_rgba(245,217,138,0.4)]`).
- **Disabled** — opacity 0.4, no cursor.
- **Hinted** (`data-idle-hint="true"`) — runs the global `breathe` keyframe.

### Card back (`CardBack`)

- Deep crimson radial gradient (`#7a1c20 → #3a0a0d → #1a0205`).
- Same paper-grain noise at low opacity.
- Brass-tinted inner edge ring.
- Four `✦` corner filigree glyphs in brass (`#d4b06a`), `opacity-80`.
- Centre crown glyph: inline SVG `M3 14 L4.5 4 L8 10 L12 2 L16 10 L19.5 4
  L21 14 Z` with brass fill and jewel highlights.

The card back is a **single shared component**. Wherever a face-down card
appears (cut deck stack, opponent's hidden hand, fanned face-down cards)
the same component is rendered.

---

## 8. Per-phase composition (prescribed)

For each phase, the Stage zone's content is **prescribed**, not invented.
A future Claude session assembles from primitives. The Hand and Action
zones follow the matrix below.

| Phase | Stage content | Hand slot | Action button |
| --- | --- | --- | --- |
| `discard` | Italic prompt ("Choose 2 cards for {your\|Brass's} crib") + dealer micro-label + small walnut plaque showing selection state ("Tap two cards" / "Pick one more" / "Ready to discard") | `HandRow` with toggle selection | `Discard` (disabled until 2 selected) |
| `cut` | Italic prompt ("Tap the deck to cut for the starter." / "Brass is cutting the deck…") + 3-card face-down deck stack with slight rotation | `null` | `Cut the deck` (disabled when not the viewer's turn) |
| `pegging` | Starter mini-card (`-6°` tilt) + pile-total brass oval plaque, then `PeggingPile`, then a walnut "Last play" plaque with suit glyph. `PeggingScoreFlash` overlays this Stage zone when a play scores. | `HandRow` with legal-card highlighting | `Say go` (when no legal play) / disabled `Play a card` / disabled `Brass is thinking` |
| `show_pone` / `show_dealer` / `show_crib` | Italic title ("Count your hand" / "Brass counts their hand" / "Count your crib" / "Brass counts their crib") + cards row (4 keep cards + starter, or 4 face-down placeholders when waiting) + `ShowBreakdown` panel when counted. `ShowReviewOverlay` overlays this Stage zone when a count finalises. | `null` | `Count` (when it's the viewer's turn) / `Next hand` (after the crib count, dealer only) / disabled `Brass is counting` / disabled `Reviewing…` |
| `complete` | "Game over" micro-label + italic win headline + brass underline ornament + skunk callout if applicable + walnut scoreboard panel showing both scores | `null` | `New game` |

The composition is *enforced* by sticking to `SurfaceLayout`. A future
session does not write a one-off layout for any phase.

---

## 9. Overlays

Two overlay shapes ship in Phase 1, both living under
`src/ui/game/overlays/`:

- **In-Stage overlays** (default — `PeggingScoreFlash`) — rendered inside
  the Stage slot's JSX tree, scoped to the Stage zone's `relative` parent
  per `CLAUDE.md` INV-12. The SurfaceHeader, HandRow slot, and Action
  button stay visible underneath.
- **Ceremonial full-viewport overlays** (the one documented exception —
  `ShowReviewOverlay`) — rendered as `fixed inset-0 z-50` with a blurred
  backdrop covering the entire page. See `CLAUDE.md` INV-12 **Exception
  (ceremonial overlays)**. This is the only sanctioned exception in
  Phase 1.

### `PeggingScoreFlash`

- Triggered when the most recent pegging play scored points (re-derived from
  the public pile via a selector — no engine call from a UI component).
- Brass plaque (or muted-bronze for opponent) flanked by laurel branches
  (`LaurelBadge`), with a soft golden ember-glow halo behind.
- Motion: spring entry (stiffness 280, damping 20) + hold ~1.2 s + fade-out
  exit. **Motion library on a `<div>`** — allowed under INV-8.
- Auto-dismiss timer routed through `lib/scheduler.ts` (INV-9).
- Label format:
  - `15 for {N}!` / `31 for {N}!`
  - `Pair for {N}!`
  - `Pair royal — {N}!` / `Double pair royal — {N}!`
  - `Run of {len} for {N}!`

### `ShowReviewOverlay`

- **True full-viewport modal** (`fixed inset-0 z-50`) with a blurred
  backdrop covering the entire page — the documented INV-12 exception. The
  show count is the emotional centerpiece of a hand and earns a real
  modal; the underlying game stays blurred but identifiable so the player
  can verify the cards being counted.
- Triggered when a count finalises (`view.showCounts[which]` becomes non-null
  and the viewer hasn't yet acknowledged via local state).
- **Morphs internally between three modes** (`breakdown`, `count_cta`,
  `waiting`) so the user never bounces back to the play screen between
  consecutive counts (pone → dealer → crib).
- Walnut-textured panel (`.surface-walnut`) at ~88% opacity inside the
  blurred backdrop.
- Shows the actor's 4-card keep + starter + breakdown panel (`.surface-felt`
  mini-panel with brass border + `LaurelBadge`-wrapped point total).
- Per-viewer local `ack: Record<"pone" | "dealer" | "crib", boolean>` state
  resets on `handIndex` change. Pressing **Next** sets the flag for the
  current `which`.
- Engine still auto-advances phase on count; this overlay is purely a UI
  gate over already-finalised state. Identical behaviour in solo and
  multiplayer.

---

## 10. Animation philosophy

**Restrained.** The motion budget:

### Pure-CSS keyframes (always preferred)

- **`breathe`** — `data-idle-hint="true"` targets. Scale 1 → 1.025 → 1,
  2.4 s, ease-in-out. Honours `prefers-reduced-motion`.
- **`ember-glow`** — under the scoring flash halo. Opacity + scale, 1.4 s.
- **`turn-pulse`** — score-rail turn dot. Box-shadow + opacity, 1.8 s.

### CSS transforms + transitions (positional motion)

- **Peg movement** — `transform: translate(...)` with a 500 ms cubic-bezier
  transition.
- **Card lifts** — `translate-y` on hover (-1) and selection (-3 to -12).

### A motion library (when used at all)

- **Non-positional only.** Score-flash entry/exit, count-up numerals on
  score change, button tap micro-feedback.
- **Never on SVG.** Never on layout-critical elements (INV-8).

### Reduced motion

Every animated affordance honours `prefers-reduced-motion: reduce`. The
keyframes are gated by a CSS query that disables them.

---

## 11. Hand row composition

- Implemented in `HandRow.tsx`. Always lives in `SurfaceLayout`'s Hand zone;
  never floats inside the Stage.
- **Slight fanned arc.** Cards rotate `-6°…+6°` around a virtual centre,
  with subtle outer-card vertical lift. Card centre-to-centre separation:
  ~38 px (tighter than `gap-1.5`).
- **Absolute-positioned cards** inside a fixed-height container so rotation
  doesn't shove neighbours.
- Selected card: snaps to `rotate(0deg) translateY(-12px)` and brings its
  brass ring and ember glow.
- Tap targets stay the full card; rotation is purely visual.
- When the viewer has no hand to display (Cut, Complete, opponent's show),
  the component returns `null`; the Hand zone in `SurfaceLayout` keeps its
  96-px reservation (INV-13).

---

## 12. UI verification checklist

Before calling any UI task complete:

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

Run sequentially, foreground, each shown before executing (`CLAUDE.md` §3.3).

Then, with the app running locally (one foreground dev server), walk
through every phase and confirm:

### Stability (the architectural invariants made visible)

- [ ] **Felt height does not change between phases.** Walk Discard → Cut →
      Pegging → Show pone → Show dealer → Show crib → Complete and watch
      the felt panel's bottom edge. It stays put.
- [ ] **HandRow zone is reserved on every phase.** The 96-px slot is visible
      even on Cut / Complete / opponent-show (just empty).
- [ ] **SettingsButton anchored top-right in the `AppShell` on every page**
      (brass disc, gear glyph). Opens the `SettingsOverlay` on tap.
- [ ] **Action button anchored bottom-right of every phase.** Same position,
      label changes. Action zone is right-aligned only — no left slot.
- [ ] **SurfaceHeader's italic turn label sits at the top of the felt on
      every phase.** Brass flourishes flank it.

### Overlays (scoped to Stage)

- [ ] `PeggingScoreFlash` overlays only the central pile area, not the
      SurfaceHeader, the HandRow, or the Action button (in-Stage,
      INV-12 default).
- [ ] `ShowReviewOverlay` covers the **entire viewport** by design
      (INV-12 documented exception). The underlying game stays **blurred
      but identifiable** so the player can verify the cards being counted;
      dismissing returns to the same game state.

### Composition

- [ ] No element overlaps another visually (typography doesn't collide;
      cards don't intersect headers).
- [ ] Hand row sits seated on the felt, not floating in a void.
- [ ] Cards have visible paper grain, layered drop shadow, brass inner edge.
- [ ] Hover lifts cards `-translate-y-1`; selected lifts to `-translate-y-3`
      with brass ring and ember glow.
- [ ] Both pegs (back + front) are visible per player; back peg leaps over
      front on each score change; positions are stable across page refresh
      (replay-stable).

### Mobile 390 × 844 (primary)

- [ ] No horizontal scroll, no vertical scroll during active gameplay.
- [ ] Cards reachable with the thumb; tap targets ≥ 44 px.
- [ ] Felt fills the viewport between the board and the bottom of the
      screen up to its `max-h` cap.

### Tablet 768 × 1024 / Desktop 1280+

- [ ] Centered column unchanged in width; visible walnut tabletop on either
      side.
- [ ] Felt caps at ~640 px; doesn't stretch absurdly on huge monitors.

### Regression watch

- [ ] No hydration warning in console on `/play/solo` refresh (`CLAUDE.md`
      INV-4).
- [ ] No bare `setTimeout` / `setInterval` introduced (lint catches; INV-9).
- [ ] No motion library on any SVG element or layout-critical container
      (INV-8).
- [ ] Solo flow works fully offline (`hasBackend()` false path; INV-10).
- [ ] Engine property test green — 2000 random-legal games complete without
      throwing.
- [ ] No new files under `src/engine/**` for a UI-only change.
- [ ] Component size budget respected (~150 lines each); split if a file
      crosses.

### Idle nudges

- [ ] Idle for ~6 s on each phase — the **correct target** breathes (the
      hand row on Discard with 0-1 selected, the "Discard" CTA with 2
      selected, the legal cards on Pegging, the "Say go" CTA when no legal
      play, the deck on Cut, the "Count" / "Next hand" CTA on Show).
- [ ] Idle hint stops on any interaction.

### The "Say go" ceremony

- [ ] During pegging with no legal play, the **"Say go"** CTA appears and
      enables.
- [ ] Tapping it passes the turn (engine auto-advances anyway; not tapping
      never freezes the game — if state moves on, the CTA simply clears).

---

## 13. Out of scope (Phase 1)

- Full settings surface (profile management, theme, preferences, friend
  list). The current `SettingsOverlay` ships with **Reset game** working;
  **How to play** and **About** are stubbed for v2.
- Photographic wood/felt/brass texture assets (Phase 1 ships with inline
  procedural noise per §5; v2 may add a `/public/textures` pipeline if a
  measurable fidelity gap appears).
- Custom skin authoring at runtime / by users. Phase 1 ships two
  parallel skin systems in `lib/board/skins.ts`, picked independently
  from the Settings overlay:
  - **4 board skins** (peg-track well): `WALNUT_CLASSIC` (default,
    gradient only), `AGED_LEATHER`, `DARK_WALNUT_WOOD`, `EMERALD_FELT`.
  - **4 felt skins** (play-area surface): `TOURNAMENT_GREEN` (default),
    `BLUE_FELT`, `BLACK_FELT`, `RED_FELT`.

  Each photographic texture is rendered at `normal` blend mode so the
  photo's true colors drive the visual. Additional curated skins are
  trivial to add to either family; user-authored skins, sharing, or a
  marketplace are v2.
- Phase-specific Stage backgrounds (one consistent felt is sufficient).
- Confetti / particle effects on scoring or winning. The laurel + ember
  glow is the celebration vocabulary.
- Sound design (Phase 1 is silent).
- Desktop polish beyond "does not break."
