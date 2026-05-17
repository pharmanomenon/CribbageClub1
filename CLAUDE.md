# CLAUDE.md — Engineering Rules for the CribbageClub Rebuild

This file gives an AI coding agent (and any human engineer) the persistent
rules for building and maintaining the CribbageClub rebuild.

**Read `README.md` first** for the product, the layering, the engine contract,
and the data model. **Read `POLISH.md`** for the layout architecture and the
visual / UX spec. This file is the *how you are allowed to build it* — the
non-negotiable invariants and the process discipline.

Every rule here exists to prevent a **specific bug class** that sank the
previous prototype. The bug-to-rule mapping is spelled out in §9. These rules
**override** any default behaviour or general best-practice instinct. Follow
them exactly.

The spec is **stack-agnostic**. Where a rule mentions a specific runtime
construct (e.g. "an effect," "a render-time initializer," "an `<svg>` group"),
it is shorthand for the analogous primitive in whatever framework the rebuild
chooses. The pattern is non-negotiable; the framework name is not.

---

## 1. Project identity

CribbageClub is a Phase 1, mobile-first **browser** app for asynchronous
cribbage with friends. Premium social tabletop — warm, cozy, tactile. Not a
casino app. Mobile is the primary surface (390 × 844 reference).

Phase 1 priorities, in order: (1) reliable cribbage rules + scoring; (2) clear
async game state; (3) **stable mobile-first single-viewport game UI** that
**does not shift between phases**; (4) friend invite flow; (5) smooth
return-to-game dashboard; (6) emotional satisfaction when points are counted;
(7) deployable build.

Do **not** build: subscriptions, ads, cosmetics, tournaments, leaderboards,
native apps, real-time multiplayer (5 s polling is fine), or desktop polish
beyond "does not break." Do not implement features outside Phase 1 unless
explicitly asked.

---

## 2. The non-negotiable architecture invariants

These are not style preferences. Violating any one of them re-introduces a
bug class the rebuild was created to eliminate. If a task seems to require
breaking one, **stop and flag it** — do not work around it.

### INV-1 — The engine is pure, total, and framework-free

`src/engine/**` contains the cribbage rules and **nothing else**:

- **No imports** of the framework, the framework's modules, anything under
  `src/ui/**`, `src/routes/**`, `src/state/**`, `src/lib/**` other than other
  pure engine helpers. Enforced at build time via an import-restriction rule.
- **No wall-clock reads** (`Date.now()` or equivalent). **No
  `Math.random()`** or unseeded randomness. **No environment access. No DOM.
  No IO.** All randomness is seeded by an explicit argument. All "now" is
  passed in if ever needed.
- The single entry point is `reduce(state, move): Reduction` — see INV-2.
- The engine can be unit-tested with **zero mocks**.

### INV-2 — One total reducer; no second game-flow code path

`reduce(state, move)` in `engine/reduce.ts` is the **only** function that
advances game state. It returns `{ ok: true, state, events }` or `{ ok: false,
reason }` — it is **total** (never throws for a game reason) and **pure**.

- Both transports (`LocalTransport`, `ServerTransport`) and the server-side
  writer call **this same `reduce`**. Game-flow logic is never re-implemented
  anywhere else.
- `GameState` carries **no `lastEvents` buffer** and **no `version` field**.
  Events are *returned* by `reduce`; `version` is transport/DB metadata only.

### INV-3 — Pegging cannot deadlock, by construction

The previous build's freeze came from the turn resting on a player who could
not act, then three defensive nets trying to catch it. In the rebuild:

- **`advancePegging(state)` in `engine/pegging.ts` is the ONE place** pegging
  turn order and sub-pile boundaries are resolved. There is no second path.
  ("Card played" and "sub-pile ended" both route through it.)
- Its **post-condition is guaranteed**: when it returns with
  `phase === "pegging"`, the seat in `state.turn` has at least one legally
  playable card. The illegal state is therefore *unrepresentable* — not
  caught.
- Its loop is **provably terminating**: every iteration strictly removes a
  card from play or ends a sub-pile.
- **There is no `settlePeggingStalemate`, no arbitrary `guard` counter, no
  scattered `hasPlayableCard` patches.** If you find yourself writing
  defensive "this should never happen" pegging code, the design is wrong —
  fix `advancePegging` instead.
- "Go" is automatic in the engine. The `say_go` move exists **only as UI
  ceremony** — the reducer accepts it, emits a `go` event, and returns state
  **unchanged**. Deleting the `say_go` move must never change a score or a
  winner.

### INV-4 — No game / RNG / clock value in a render-time initializer

This is the structural fix for the original hydration error.

- **Never** seed game state, RNG, or any clock-derived value inside a
  render-time initializer (e.g. `useState(() => freshGame(...))`,
  `useState(() => Date.now())`, equivalent constructs in your framework).
  Never derive such a value at module level.
- The canonical state store is **created with `state: null`**.
- It is hydrated **only** by `init(transport)`, called **inside a lifecycle
  effect** in the `GameProvider` shell — or by an explicit user action ("New
  game").
- Because `state` is `null` on the first server render *and* the first client
  render, the markup matches and hydration cannot mismatch.
- **Do not** disable SSR for a route to "fix" a hydration error. That is the
  band-aid the rebuild deleted. If you see a hydration mismatch, you have
  violated this rule somewhere — find the non-deterministic initializer.

### INV-5 — One core, two transports; state lives in one canonical store

- There is **one** game-flow core: the engine's `reduce`.
- There are **two** transports behind the `GameTransport` interface:
  `LocalTransport` (solo: localStorage + AI) and `ServerTransport` (live:
  server actions + one shared poller). They differ only in persistence and
  progression-triggering. They do **not** contain game rules.
- There is **one** store: the canonical `useGameStore`. Do **not** add a
  second store, a Context-based game state, or component-local state mirrors
  of game state.
- Per-mode controller hooks that re-implement the flow must not exist.

### INV-6 — Components read state via selectors; no controller prop drilling

- Per-phase Surface components and the board read state with selectors,
  pulling **only** the slice they need.
- **Do not** thread a `controller` / the whole store / `view` object down
  through `GameStage` into every child. `GameStage` is thin: it picks a
  Surface by `phase` and renders the header + board + felt frame.
- Derived UI values (turn label, "1 of 2 selected", legal-card sets) are
  computed **once** in pure selectors (`src/state/selectors.ts`) or a
  per-surface view hook — never duplicated across components.

### INV-7 — The UI never sees the opponent's hand outside the show phases

All state reaches components through `viewForSeat(state, viewerSeat)`. The
store runs it on every update; components receive `ViewerState`.

- **During `discard`, `cut`, `pegging`**: the opponent is exposed only as
  counts (`opponentHandCount`, `opponentKeepCount`).
- **During `show_pone`, `show_dealer`, `show_crib`, `complete`**: the
  opponent's `keep` is exposed (cribbage explicitly requires both players to
  see the cards being counted for verification). The crib is exposed during
  `show_crib` and `complete` only.
- Never pass raw `GameState` into the component tree. The phase-gating is
  done in `viewForSeat` once, not scattered across surfaces.

### INV-8 — A motion library is never used for layout-critical or SVG positioning

This is the structural fix for "pegs rendered at origin (0,0)."

- Animating an SVG element's position via a motion library (e.g.
  `motion.g animate={{ x, y }}`) **silently fails** to emit an SVG transform
  in many libraries. **Never** position an SVG element with a motion library.
- Peg movement on the board is a plain **CSS `transform: translate(...)`**
  plus a CSS `transition`. The score→coordinate math is pure
  (`lib/board/geometry.ts`) and unit-tested.
- A motion library is allowed **only** for non-positional delight: card
  flips, banner fades, score-count pops, button tap feedback. See `POLISH.md`
  for the allowed list.
- Idle hints use a **pure CSS keyframe** (e.g. `.animate-breathe`), not a
  motion library — it would conflict with shared-id card transitions.

### INV-9 — Every timer has an owner with guaranteed cleanup

This is the structural fix for runaway timers / process instability.

- **No bare `setTimeout` / `setInterval` in a component body.** Ever.
  Enforced at lint time.
- `lib/scheduler.ts` is the single sanctioned owner of raw timers outside
  explicitly-reviewed hooks. It returns cancel tokens; callers hold and
  cancel them.
- The AI think-delay, the idle-hint timeout, and scoring-flash auto-dismiss
  all route through the scheduler or an owning hook (`useIdleHint` owns and
  cleans its own timer — that is the template).
- `ServerTransport` owns **one** ref-counted poller per `gameId`, torn down
  on the last unsubscribe. Never one poller per mounted component.
- A diff that adds a bare timer in a component is rejected — route it
  through an owning hook or the scheduler.

### INV-10 — Offline is a selected transport, not a caught exception

- `hasBackend()` (`lib/backend/config.ts`) is checked at **every** backend
  boundary (client, server, middleware).
- When it is `false`, the app **selects `LocalTransport`** and runs fully
  offline. No code path *throws* because an env var is missing. There is no
  `requireBackendEnv()` that throws on import.

### INV-11 — Felt grid is fixed; only the Stage zone's content varies between phases

This is the structural fix for layout instability between phases.

- The felt panel is reified as a **single shared layout primitive**
  (`SurfaceLayout`) that owns a three-zone CSS grid: **Stage / Hand /
  Action**, with 1-px walnut/brass `wood-divider` rules between zones.
  Surfaces compose into the grid by passing the three slots; they **never**
  own their own root grid.
- Stage zone: `1fr min-h-180`, `relative`, `overflow-hidden`, content
  centered.
- Hand zone: **always 96 px reserved**, even on phases without a viewer hand.
- Action zone: **60 px**, `flex items-center justify-end px-4 pb-2 pt-1` —
  the surface's action button is the only thing in the zone. **Action is
  right-aligned only**; meta UI (settings, profile, sign-in) lives in the
  `AppShell` top nav, not in the felt grid.
- The felt itself has `flex-1` with **explicit `min-h: 420px` and `max-h:
  min(640px, calc(100dvh - 280px))`**. It does not intrinsic-size to its
  content.
- If you find yourself writing a new layout in a surface, you are violating
  this rule — compose through `SurfaceLayout` instead.

### INV-12 — Overlays scope to the Stage zone, not the felt

This is the structural fix for "scoring overlay covered the turn label and
the action button."

- **By default**, overlays that play *inside* an active hand are rendered
  **inside the Stage slot's JSX tree**. Their `absolute inset-0` therefore
  scopes to the Stage's `relative` parent — not the felt, not the route,
  not the body. `PeggingScoreFlash` is the canonical example.
- For in-Stage overlays, the SurfaceHeader (turn label), the HandRow slot,
  and the Action button stay visible underneath. The overlay reads as
  **anchored to the play zone**, never as a floating modal that covers
  everything.

**Exception (ceremonial overlays).** `ShowReviewOverlay` is a deliberate
full-viewport modal (`fixed inset-0 z-50`) with a blurred backdrop. The
show count is the emotional centerpiece of a hand and earns a real modal
that pauses the entire screen; the underlying game stays blurred but
identifiable so the player can verify the cards being counted. **This is
the only sanctioned exception in Phase 1.** A new full-viewport overlay
must be justified the same way (a single explicit ceremonial moment) and
declared here — never silently introduced.

### INV-13 — HandRow zone is always reserved

This is the structural fix for "layout shifted vertically when HandRow
disappeared on Cut / Complete."

- The 96-px Hand slot is part of `SurfaceLayout`'s grid on **every** phase,
  even when the viewer has no hand to display (Cut, Complete, opponent's
  show). Surfaces pass `hand={null}` for those phases; the slot stays
  reserved.
- The `HandRow` component itself returns `null` when the viewer's hand is
  empty — it does **not** self-manage its presence in the surface flow.

### INV-14 — The felt has explicit `min-h` and `max-h`

This is the structural fix for "felt resized between phases" and "felt
stretched absurdly on desktop."

- The felt is `flex-1` against a parent column that carries `min-h-dvh`. It
  is **not** `flex-1` against a content-sized parent.
- **`min-h: 420px`** so even small mobiles get a substantial play zone.
- **`max-h: min(640px, calc(100dvh - 280px))`** so the felt never stretches
  beyond a luxury-tabletop proportion on large screens. Below the cap, the
  body's wood-grain background fills the remainder of the viewport.

### INV-15 — Score-history snapshot is engine state, mutated through one helper

This is the structural fix for "back peg always sat at `score - 1`, both
pegs moved together."

- `GameState.previousScores: { player_one, player_two }` lives alongside
  `scores` in canonical state. It is **not** a UI-layer derivation.
- **The only path that mutates `scores[seat]` is `bumpScore` in
  `engine/applyScore.ts`.** It snapshots `previousScores[seat] = scores[seat]`
  before applying the increment. Every score-touching site in `reduce` and
  `advancePegging` routes through this helper.
- Invariant: `0 ≤ previousScores[seat] ≤ scores[seat] ≤ 121`.
- Replay-stable: `previousScores` is reproduced exactly when a recorded move
  list is replayed.
- **Transport-layer migration:** older persisted saves predate this field.
  The transport's `load` forward-migrates by seeding `previousScores ←
  scores`. The view-layer selector also carries a defensive fallback. No
  persisted save should ever crash the renderer.

---

## 3. Process & dev-workflow discipline

The previous workflow left runaway Node processes, multiple dev servers, and
watch-mode runners behind. These rules are **mandatory for every AI-assisted
session**.

### 3.1 Commands

- **Show the exact command before running it, and wait for approval.** Every
  shell / npm / git / build / test command is printed first. No exceptions.
- Prefer the dedicated read tools (file search, content search, file read)
  over shelling out. Exploration should not spawn processes.
- Never run a command that is purely a guess. If you do not know what it
  will do, do not run it.

### 3.2 Servers & background processes

- **Exactly one dev server at a time.** Before suggesting `npm run dev`,
  confirm nothing is already serving the port. Never start a second.
- The dev server runs **foreground**, started by a human unless explicitly
  asked. Never `npm run dev &`. Never detach it.
- **No background watchers.** No watch-mode test runners, no file-watcher
  side processes, no long-lived background tasks.
- **Never leave a process running at the end of a turn.** Anything you
  start, you stop — or you explicitly hand it to the user and say so.

### 3.3 Tests & builds

- Tests run **one-shot**: `vitest run` (or your framework's equivalent),
  never watch mode.
- Builds run **one-shot**: `npm run build`.
- After any structural change, run, sequentially and foreground, each shown
  first: `lint → typecheck → test → build`.
- If a command fails, fix the **root cause**. Never suppress an error, skip
  a failing test, or silence a type error to make a command pass.

### 3.4 General operating rules

- For multi-file or uncertain tasks: explore first → explain the plan
  briefly → implement in small steps → verify with commands → summarise
  changed files and remaining risks. For small obvious fixes, implement
  directly.
- Do not make broad architecture rewrites without first explaining the plan.
- Do not claim the app works until it is verified. Do not hide failing tests.
- Prefer a working narrow slice over a broad, incomplete system.
- Ask at most one clarifying question, and only when truly blocked.
- If context gets large, summarise state and suggest continuing in a fresh
  session.

---

## 4. Architecture rules — where code lives

The `src/` layering (full tree in `README.md` §4). Three layers, strictly
ordered, plus a layout-primitives substrate.

```text
src/engine/      PURE rules.          imports: nothing in this repo except other engine modules
src/state/       state + transports.  imports: src/engine/**, src/lib/**        (never UI)
src/ui/          UI surfaces & shells. imports: src/state/**, src/lib/**, engine TYPES ONLY
src/routes/      framework routes.    composes UI from primitives; server actions in src/server/**
```

### Enforced by build-time import restrictions

Add `no-restricted-imports` (or equivalent) rules so the build fails on a
layering violation:

- `src/engine/**` may **not** import the framework, anything under
  `src/ui/**`, `src/routes/**`, `src/state/**`, or any IO-bearing module.
- `src/state/**` may **not** import `src/ui/**` or `src/routes/**`.
- `src/ui/**` may import `src/engine/types` (types only) but must not import
  `src/engine/reduce` or call the engine directly — it goes through the store.

### The layout-primitives substrate

A small set of shared layout primitives lives under `src/ui/primitives/`:

- **`SurfaceLayout`** — the three-zone grid (Stage / Hand / Action) with
  1-px wood dividers between zones. Reifies INV-11.
- **`SurfaceHeader`** — italic turn label flanked by brass flourishes; lives
  above the grid as the felt's first row.
- **`ActionButton`** — the brass-plaque action button that lives in every
  surface's Action zone (`Discard`, `Say go`, `Cut the deck`, `Count`,
  `Next hand`, `New game`, or a disabled `… thinking`). Carries the
  idle-hint breathe affordance when the viewer has a legal move.
- **`SettingsButton`** + **`SettingsOverlay`** — the gear-glyph brass disc
  in the `AppShell` top-right and the full-viewport settings modal it opens.
  Phase 1 items: **Board** (picks one of 4 board skins for the peg-track
  well — state lives in `usePreferences.boardSkinId`), **Felt** (picks
  one of 4 felt colors for the play surface — state lives in
  `usePreferences.feltSkinId`), **Reset game** (working, with confirm
  step), **How to play** / **About** (stubbed for v2). This is meta UI,
  not in-game UI — it does **not** live in the felt's Action zone.
- **`BoardCornerScroll`** — pure-SVG brass corner ornament, rotated 4× on
  the felt.
- **`LaurelBadge`** — pure-SVG laurel branches flanking child content; used
  by the scoring flash and the show review.
- **`PlayingCard`** + **`CardBack`** — the canonical card primitives.

### Game shells (composed from primitives)

These are not in `primitives/` but are the named compositions a new
contributor or future session must know about:

- **`AppShell`** (`src/ui/layout/`) — the persistent top nav rendered on
  every page. Carries the `WordMark` on the left and, on the right, a
  **segmented tarnished-brass pill** (`.surface-brass-dark` +
  `.inset-brass-edge`) housing the `Solo` link and the `Sign in` /
  **Offline** indicator (via `hasBackend()`), divided by a 1-px engraved
  separator stroke. The `SettingsButton` (brighter brass disc) sits as a
  sibling immediately to the right of the pill. **All meta UI lives
  here**, not inside the game.
- **`GameStage`** (`src/ui/game/`) — page-level composition for `/play/solo`
  and `/games/[gameId]`. Stays thin per INV-6: picks a Surface by `phase`
  and renders the header strip, the board, and the felt frame, then mounts
  the active surface inside the felt via `SurfaceLayout`.
- **`HeaderStrip` + `PhaseChip`** (`src/ui/game/`) — the ~32 px header row
  at the top of the felt plate, composed as two matched inlaid plaques.
  **Left:** `PhaseChip` — brass pill with engraved dark text showing the
  current phase (`Discard`, `Pegging`, etc.) and a pulsing brass
  turn-dot. **Right:** a matching walnut pill (`.surface-walnut` +
  `.inset-brass-edge`) showing `HAND N · VS OPPONENT`, with the
  `.text-raised-wood` text recipe so the cream lettering reads as
  physically raised off the wood surface.
- **`src/ui/game/overlays/`** — `PeggingScoreFlash` (in-Stage, scoped per
  INV-12) and `ShowReviewOverlay` (full-viewport, INV-12 documented
  exception).

New surfaces are **composed** from these primitives and shells. They are
not designed from scratch.

### Placement rules

- **Cribbage rules / scoring / state transitions** → `src/engine/`. UI
  components must never contain scoring or turn-resolution logic.
- **Store, transports, selectors, the `GameProvider`** → `src/state/`. Cross-game user preferences (board skin + felt skin, two independent pickers) live in `src/state/usePreferences.ts` (a separate Zustand store with `boardSkinId` + `feltSkinId` fields, persisted together to `localStorage["cribbageclub.prefs.v1"]`; hydrated once on first mount by `PreferencesHydrator` rendered from `AppShell`, per INV-4).
- **Pure board geometry** (`scoreToXY`, serpentine path) → `lib/board/geometry.ts`.
- **The single timer owner** → `lib/scheduler.ts`.
- **Backend client/server/middleware/config** → `lib/backend/`.
- **Server actions** → `src/server/`. `src/server/games.ts` is the **only**
  writer to game state in the DB; it validates the caller's identity against
  `game_players.seat` and uses optimistic concurrency on
  `game_state.version`.
- **Game UI** → `src/ui/game/` (board parts under `board/`, per-phase
  surfaces under `surfaces/`, primitives under `primitives/`). **App shell**
  → `src/ui/layout/`. **Marketing** → `src/ui/marketing/`. **Brand glyphs**
  → `src/ui/brand/`.

---

## 5. Code style

- Strict-typed language; equivalent of `strict: true`. **Explicit types for
  all engine and game-state code** — `GameState`, `Move`, `GameEvent`,
  `Reduction`, scoring results.
- ES modules. Functional UI components only.
- Utility-first styling or equivalent; design tokens for shared colour,
  shadow, and texture recipes.
- **Keep components small** — target ≤ ~150 lines, one responsibility each.
  A component that grows past that is split: extract a view hook (the
  memos/derived state) and/or sub-components. Prefer composition over giant
  components.
- A motion library only where motion improves comprehension or delight, and
  never in violation of INV-8.
- Do not hardcode secrets. Backend keys live only in environment variables.
- No dead code, no commented-out blocks, no `console.debug` scaffolding left
  in. (The property test means that scaffolding is never needed.)

---

## 6. Testing requirements

The engine is the most-tested part of the codebase. Scoring and state-
transition logic **must** have tests, and the tests are the behavioural spec.

### 6.1 Engine unit tests

Minimum scoring coverage (all must pass):

- `5-J-5-5` + cut `5` (J matches cut suit) → **29**
- four `5`s without nobs → **28**
- representative **fifteens**
- **pairs**, pair royal, double pair royal
- **runs with duplicate ranks** (double and triple runs)
- **flush** — hand rule, and the **crib flush** rule (4-card flush in the
  crib = 0)
- **nobs** adds 1
- pegging: **pair** (2), **triple** (6), **four-of-a-kind** (12), **15** (2),
  **31** (2)
- go / last card / thirty-one transitions

### 6.2 The property test (mandatory)

Simulate **≥ 2000 complete games**, each driven by a random *legal*-move
chooser. Assert every game:

1. never throws,
2. has every `reduce` call return within a bounded step count,
3. reaches `phase === "complete"` with a `winner`,
4. satisfies `assertInvariants` at **every** intermediate step,
5. is **replay-stable** — `replay(seed, dealer, recordedMoves)` reproduces
   the identical final state.

This test is the regression net for the entire freeze class of bug. **It
must exist and stay green.** If pegging logic changes, this test must still
pass with no "defensive net" added.

### 6.3 `assertInvariants`

`reduce` calls `assertInvariants(nextState)` when not in production. It
checks: 52-card conservation, score bounds `0..121`, `winner` set iff a
score ≥ 121, `turnCanAct` during `pegging`, `runningTotal` matches `pile`,
one actor per `show_*`, and `0 ≤ previousScores[seat] ≤ scores[seat]`.

### 6.4 Board geometry test

Assert `scoreToXY` for `0, 1, 30, 31, 60, 61, 90, 91, 120, 121` lands on the
expected row, lane, and direction (the serpentine turn points). This is the
regression net for "pegs render in the wrong place."

### 6.5 Score-history test

Assert `bumpScore` snapshots prior values correctly, clamps at 121, only
updates the seat that scored, and that the invariant `previousScores[seat]
≤ scores[seat]` holds across a complete hand walk.

### 6.6 When you change logic

- Changing **scoring** → run the scoring tests.
- Changing **pegging or any state transition** → run `game-state` tests
  **and** the property test. A green property test is the bar; a new
  defensive net is not.
- Changing **board geometry** → run `geometry.test.ts`.
- Changing **layout primitives** → run the visual verification checklist in
  POLISH.md §12 (the property test will not catch a layout shift).

---

## 7. Security & privacy

- Credentials only in environment variables. Never commit `.env.local`.
- Row Level Security on **every** game-related table. `is_game_member` helper.
- Server-side writer validates the caller's identity against
  `game_players.seat` before mutating.
- Never expose private game state to non-members; the UI never renders the
  opponent's hand outside the show phases (INV-7).
- Prefer limited reactions over open chat in Phase 1 — avoids moderation
  complexity.

---

## 8. Git workflow

- Before major changes: inspect `git status`; do not overwrite uncommitted
  user work.
- Create **new** commits; do not amend unless explicitly asked. Never
  force-push to `main`. Never skip hooks.
- Stage specific files by name; do not `git add -A` blindly (avoids
  committing secrets/artifacts).
- **Only commit when explicitly asked.**
- After successful work: summarise changed files; mention tests/builds run;
  mention known limitations; suggest a clear next step.

---

## 9. Anti-pattern catalogue — bug → structural rule

Every rule in this file traces to a real failure in the previous prototype.
If you are ever tempted to break a rule, re-read the failure it prevents.

| Previous failure | Root cause | The rule that prevents it |
| --- | --- | --- |
| **Hydration mismatch** on `/play/solo` refresh | Game state seeded with `Date.now()` in a `useState(() => …)` render-time initializer → server and client decks differed. Band-aided with route SSR disabled. | **INV-4** — no game/RNG/clock value in a render-time initializer; the store starts `null` and is hydrated in a lifecycle effect. Hydration mismatch becomes unrepresentable. |
| **Pegging freeze** ("Round finishing" deadlock) | The turn could rest on a player with no legal move; the engine *caught* it with three defensive nets instead of preventing it. | **INV-2 + INV-3** — one total reducer; `advancePegging` is the single resolver with a guaranteed post-condition and a provably-terminating loop. The illegal state cannot exist. The **property test** (§6.2) proves it across 2000+ games. |
| **Pegs rendered at origin (0,0)** | `motion.g animate={{x,y}}` from the motion library silently emitted no SVG transform. Band-aided with a raw CSS transform. | **INV-8** — a motion library is never used for layout-critical/SVG positioning; pegs move via pure CSS transform over unit-tested geometry. |
| **Solo/multiplayer logic drift; AI double-firing** | Per-mode controller hooks each re-implemented game flow; the AI was triggered by an effect watching game state. | **INV-2 + INV-5** — one `reduce`; one store; two thin transports. The AI is driven inside `LocalTransport`, not by a UI effect watching state. |
| **Controller prop-drilling; duplicated turn-label logic** | The whole `controller` object was threaded through `GameStage` into every Surface; turn-label logic was re-derived in several places. | **INV-6** — components read slices via selectors; derived values computed once in `selectors.ts` / view hooks. |
| **Runaway Node / multiple dev servers / leaked timers** | Per-component pollers; scattered uncleaned `setTimeout`s; loosely managed dev-server lifecycle. | **INV-9 + §3** — every timer has an owner with guaranteed cleanup; one shared scheduler; one ref-counted poller per game; one foreground dev server; one-shot tests/builds; never leave a process running. |
| **App throws when backend env is absent** | `requireBackendEnv()` threw; "offline mode" was an exception path, not a design. | **INV-10** — `hasBackend()` checked at every boundary; offline is a *selected transport*. Nothing throws on a missing env var. |
| **Oversized components** | No size budget; geometry, JSX, and derived state all in one file. | **§5** — ≤ ~150-line budget, one responsibility; pure geometry extracted; surfaces split into surface + view hook. |
| **Felt panel resized between phases** | Per-surface intrinsic sizing with no shared grid; surfaces owned their own root layout. | **INV-11** (fixed felt grid via `SurfaceLayout`) **+ INV-14** (explicit min/max heights). |
| **Scoring overlay covered the turn label and the action button** | Overlay used `absolute inset-0` of the whole felt or the whole surface. | **INV-12** — in-Stage overlays (e.g. `PeggingScoreFlash`) scope to the Stage zone parent; SurfaceHeader, HandRow slot, and Action button stay visible underneath. `ShowReviewOverlay` is the one documented full-viewport exception (ceremonial moment). |
| **Layout shifted vertically when HandRow disappeared on Cut/Complete** | `HandRow` self-managed its presence in the surface flow; on phases without a viewer hand it collapsed entirely. | **INV-13** — HandRow zone always reserved by `SurfaceLayout`; the component returns `null` when empty, the slot stays. |
| **Back peg always sat at `score - 1`; both pegs moved together** | Derivation from current score (`score - 1`) instead of state-tracked prior score. | **INV-15** — score-history snapshot is engine state; the only mutation path is `bumpScore`, which snapshots prior values. |
| **Older `localStorage` saves crashed the renderer after `previousScores` was added** | State schema evolved without a forward-migration on load. | **INV-15 (migration clause)** — the transport's `load` forward-migrates any missing field with a safe default; the view selector carries a defensive fallback as a second line of defense. |

---

## 10. Definition of done

A task is done when:

- All relevant invariants in §2 hold (no new violation introduced).
- `lint`, `typecheck`, `test`, `build` all pass — shown and run one-shot,
  foreground.
- Engine changes keep the **property test** green **without** a new
  defensive net.
- The UI verification checklist in `POLISH.md` passes for any UI change.
- The felt panel's footprint did not change between phases (INV-11 / INV-14).
- Overlays did not cover unrelated chrome (INV-12).
- No process was left running; changed files are summarised; known risks are
  stated.
