# CribbageClub — Rebuild Specification (`/spawn`)

> **This `spawn/` folder is a self-contained clean-room rebuild spec.**
>
> A developer (or an AI coding agent) can build CribbageClub from scratch using
> **only** the three files in this folder:
>
> - `README.md` — this file: product, architecture, gameplay engine, data model, build & deploy
> - `CLAUDE.md` — engineering rules, architecture invariants, process discipline
> - `POLISH.md` — layout architecture + visual material direction + composition spec
>
> Do **not** copy the previous implementation's source tree. The rebuild exists
> specifically to shed the layout architecture's accumulated debt. Where the
> previous code was correct (the scoring math, the pegging post-condition design,
> the per-seat view redaction), this document restates the *behaviour* — you
> re-create it against this spec; you do not inherit files blindly.
>
> The spec is **stack-agnostic**. The reference implementation chose a specific
> set of libraries (listed once in §3 as a sidebar); the rules and patterns work
> equally well on adjacent stacks. Where the language uses framework-leaning
> terminology, it is illustrative.

---

## 1. Why this rebuild exists

The previous CribbageClub prototype worked, but accumulated structural debt that
produced a recurring class of bugs. Each failure below traces to an
*architectural* cause, not a typo — which is why patching never held:

| # | Symptom | Root architectural cause |
| - | --- | --- |
| 1 | Hydration mismatch on solo-game refresh | Game state was seeded with a wall-clock value inside a render-time initializer. Server and client produced different decks. Band-aided by disabling SSR for the route. |
| 2 | Pegging freeze (the "Round finishing" deadlock) | The pegging turn could come to rest on a player who had no legal move. The engine *caught* this with three defensive nets instead of making it *impossible*. |
| 3 | Pegs rendered at the SVG origin | A motion library was used to animate SVG group `x/y` — many motion libraries silently emit no SVG transform. Band-aided with a raw CSS transform. |
| 4 | Solo and multiplayer logic drift; AI double-firing | Each mode re-implemented game-flow. AI was driven by an effect watching state, which re-fires on every render. |
| 5 | Process instability / runaway timers | Each live game mounted its own poller; timers were scattered and inconsistently cleaned up. |
| 6 | **Layout instability between phases** | Per-surface composition with no shared grid; overlays scoped to the wrong parent; hand row vanished and reappeared on phase change. The felt panel resized between Cut / Discard / Pegging / Show, overlays covered unrelated chrome, vertical rhythm drifted, surfaces felt like stacked mobile widgets instead of one luxury table. |

**Mandate:** preserve the *identical user-facing product* — the same gameplay
flow, the same screens, the same scoring, the same interactions — while making
each of those six failure modes **structurally impossible**, not merely
patched. The *how* lives in `CLAUDE.md` (rules) and `POLISH.md` (visual + layout
spec). The *what* lives here.

---

## 2. Product

CribbageClub is a Phase 1, mobile-first **browser** app for asynchronous
cribbage with friends. It is a polished web MVP — not a native app, not a
casino app.

### Positioning

A **premium social tabletop**: cozy, competitive, calm, tactile, satisfying.
"Words With Friends energy, for cribbage." Warm walnut and brass, ivory cards,
restrained motion. The app should feel like *a handcrafted luxury cribbage set
digitally brought to life*, not *a responsive card-game app with luxury
textures*.

Avoid: gambling/casino patterns, pay-to-win, cluttered mobile-game sludge,
monetization before retention exists.

### Core promise

> Play more. Connect deeper.

Easy to check, easy to resume, satisfying when points are counted, polished
enough to feel real from the first public link.

### Phase 1 scope — included

- Mobile-first responsive browser app (primary reference viewport **390 × 844**)
- Marketing landing page
- Account creation / sign-in (anonymous + magic-link OTP)
- Home dashboard with active games
- Start a game with a friend; invite by link
- Asynchronous 2-player game flow, turn state persisted server-side
- A complete, tested cribbage scoring + rules engine
- Single shared peg board (both players, two tracks, one walnut plate)
- A fully playable **solo** game vs the in-app AI opponent, **Brass**
- Front/back peg "leapfrog" behaviour on every score change
- Show-phase review screens with per-viewer "Next" gates so neither player
  misses a score reveal
- Basic profile, basic game history, limited reactions
- Deploy to a static-friendly host; backend on a managed Postgres + Auth platform

### Phase 1 scope — explicitly excluded

Native iOS/Android, app-store submission, paid subscriptions, ads, cosmetic
marketplace, tournaments, global leaderboards, complex matchmaking, voice/video,
true real-time multiplayer (5-second polling is acceptable for Phase 1), and
desktop/tablet UI polish *beyond not breaking*. A `SettingsButton` in the
top-right of the `AppShell` nav opens a `SettingsOverlay` containing a working
**Reset game** action plus stubbed **How to play** and **About** rows. The
full settings surface (profile management, theme, preferences, friend list)
is v2 work.

### Phase 1 success criteria

Phase 1 is done when a real user can: sign in → start or accept a game invite
→ take turns asynchronously → see score and board state persist → return
later and resume → play a game to 121 → do all of it comfortably from a phone
browser **with no vertical scrolling during play** → and say *"this feels
polished enough to keep using."*

---

## 3. Conceptual stack (stack-agnostic)

The spec describes patterns and architectures, not specific libraries. Any
implementation must provide:

| Concern | Required capability |
| --- | --- |
| Framework | A modern reactive web framework with server-side rendering and route-level code splitting. |
| Language | A strict-typed language. All engine and game-state code carries explicit types — no implicit `any`. |
| Styling | A utility-first or design-token-driven styling system that supports inline SVG `url(...)` backgrounds and CSS custom properties. |
| Canonical state | A single state container, created empty and hydrated post-mount inside a lifecycle effect — **never** in a render-time initializer (this is the structural fix for the hydration failure). |
| Selectors | Components subscribe to slices, never to the whole canonical store. No controller prop-drilling. |
| Backend | A Postgres-class database with row-level security, optimistic concurrency on the game-state row, and a single server-authoritative writer module for game state. |
| Auth | Anonymous sign-in plus magic-link OTP. The capability check (`hasBackend()`) gates every server touchpoint. |
| Hosting | A host with static-site + serverless function support. |
| Testing | A test runner that supports running the entire engine suite headless in seconds (the property test of ≥2000 games must complete in <5s on commodity hardware). |
| Motion library (optional) | Allowed *surgically* for non-positional, non-SVG delight only. See POLISH.md §10. |

> **Reference implementation sidebar.** The historical first build used
> Next.js 15 (App Router) on React 19, TypeScript, Tailwind v4, Zustand for the
> store, shadcn/ui primitives, Framer Motion (surgical), Supabase for backend,
> and Vercel for hosting. Listed once for context; not prescribed. A future
> rebuild may swap any of these for an equivalent that meets the capability
> table above.

---

## 4. Repository layering — three layers, strictly ordered

```text
project-root/
  spawn/                     # this folder — the rebuild spec
    README.md
    CLAUDE.md
    POLISH.md
  README.md                  # generated from spawn/README.md
  CLAUDE.md                  # generated from spawn/CLAUDE.md
  POLISH.md                  # generated from spawn/POLISH.md
  src/
    engine/                  # PURE rules. No framework imports.
    state/                   # canonical store + transports. Imports engine; never UI.
    ui/                      # surfaces, primitives, route shells. Reads state via selectors.
    lib/                     # shared utilities — board geometry, scheduler, backend client.
    routes/                  # framework-specific route files; compose UI from primitives.
  backend/
    schema.sql               # snapshot for fresh-project bootstrap
    migrations/
      0001_initial.sql       # ordered, append-only
```

### The three layers, top to bottom

1. **`engine/`** — the cribbage rules. **Pure functions only.** No framework
   imports. No DOM. No environment access. No wall-clock reads. No randomness
   that is not seeded by an explicit argument. Unit-testable with zero mocks.
   *Build-time enforced: this layer may not import from `state/`, `ui/`, the
   framework, or any IO-bearing module.*

2. **`state/`** — state management. Owns the canonical store and the two
   transports. Imports `engine/`. Never imports `ui/`.

3. **`ui/`** — the layout primitives, the surfaces, and the route shells.
   Reads state via selectors. **Never re-implements rules.** Composed from a
   small set of shared layout primitives (see §9 and POLISH.md §3).

---

## 5. The cribbage engine

The engine is the heart of the rebuild and the place the old architecture hurt
most. The previous freeze bug was not a logic typo — it was a *design* in
which an illegal state (the turn resting on a player who cannot act) was
*representable*, then caught after the fact. The rebuild's engine makes that
state **unrepresentable**.

### 5.1 The total reducer — the single entry point

```ts
// engine/reduce.ts
export type Reduction =
  | { ok: true; state: GameState; events: GameEvent[] }
  | { ok: false; reason: RejectReason };

export function reduce(state: GameState, move: Move): Reduction;
```

Rules for `reduce`:

- **Pure and total.** Every `(state, move)` pair either returns a valid next
  state or a typed rejection. It never throws for game reasons. It never reads
  the clock, the environment, or unseeded randomness.
- **Events are returned, not stored.** `GameState` does **not** carry a
  `lastEvents` ring buffer. `reduce` returns the events produced by *this*
  transition; the `state/` layer keeps whatever UI history buffer it wants.
  This keeps `GameState` small, value-comparable, and trivially replayable.
- **No `version` field in the engine.** `version` is optimistic-concurrency
  metadata that belongs to the *transport/DB layer* (§7), not to game rules.
- **`reduce` calls `assertInvariants(nextState)` in non-production builds** —
  free in prod, a tripwire everywhere else.

### 5.2 The phase machine

```ts
type Phase =
  | "discard"      // both seats discard 2 → crib
  | "cut"          // non-dealer cuts; "his heels" (J) scores 2 for dealer
  | "pegging"      // the play; sub-piles to 31
  | "show_pone"    // non-dealer counts their hand
  | "show_dealer"  // dealer counts their hand
  | "show_crib"    // dealer counts the crib
  | "complete";    // someone reached 121
```

Each `show_*` phase has **exactly one actor**. Whose count it is, is encoded
in the phase itself — never derived from scattered `countedShow` booleans.

### 5.3 Pegging — the deadlock made impossible

This is the core fix. Two design rules:

**Rule 1 — one resolver.** There is exactly one private function that resolves
pegging turn order and sub-pile boundaries:

```ts
// engine/pegging.ts
function advancePegging(state: GameState): { state: GameState; events: GameEvent[] };
```

Both "a card was just played" and "a sub-pile just ended" route through it.
There is **no second code path**.

**Rule 2 — `advancePegging` guarantees its post-condition.** When it returns
with `phase === "pegging"`, the seat in `state.turn` **always has at least one
card that can legally be played** (a card whose value ≤ `31 − runningTotal`).
The loop is *provably terminating* — every iteration strictly removes a card
from play or ends a sub-pile, so it cannot spin:

```text
advancePegging(state):
  loop:
    if both hands empty                   -> finish pegging; phase = "show_pone"; return
    if runningTotal == 31 OR neither seat can play (sub-pile is dead):
        -> award last-card / 31 points; clear the sub-pile;
           lead = the seat that did NOT lay the last card
                  (if that seat is empty-handed, the other seat); continue
    if state.turn has a card that fits    -> return   (the ONLY resting state)
    else                                  -> state.turn = otherSeat(state.turn); continue
```

Consequences:

- **There is no `settlePeggingStalemate`, no `guard < 8`, no scattered
  `hasPlayableCard` checks.** Those were symptoms of a design that allowed
  the bad state. The rebuild deletes them.
- **"Go" is automatic.** The reducer auto-advances past a seat with no legal
  play. `PeggingState` shrinks accordingly — no `saidGo` flag:

  ```ts
  type PeggingState = {
    pile: PeggingPlay[];        // cards laid in the current sub-pile, in play order
    runningTotal: number;       // always equals the value-sum of `pile`
    lastToPlay: Seat | null;    // laid the most recent card; gets the last-card point
  };
  ```

- **The `Move` union keeps a `say_go` move — but it is a *ceremony*, not a
  rule.** Players keep the familiar "Say go" tap. The reducer **accepts**
  `{ type: "say_go", seat }` when it is that seat's turn and they genuinely
  have no legal play, and it is a **no-op on game state** — the engine has
  already auto-advanced; the move simply produces a `go` event for the UI/history
  and returns the state unchanged. **Removing the `say_go` move from the
  codebase would never change a score or a winner.**

### 5.4 The `Move` union

```ts
type Move =
  | { type: "discard";   seat: Seat; cards: [CardId, CardId] }
  | { type: "cut";       seat: Seat }                 // only the non-dealer; cut is engine-derived
  | { type: "play";      seat: Seat; card: CardId }   // the only state-changing pegging move
  | { type: "say_go";    seat: Seat }                 // ceremony only — no-op on state
  | { type: "count";     seat: Seat }                 // count the current show_* phase's hand/crib
  | { type: "deal_next" };                            // start the next hand
```

All move payloads are validated at the transport boundary before they reach
`reduce` — but `reduce` is *also* total and rejects anything illegal, so a
malformed move can never corrupt state.

### 5.5 Score-history snapshot — the front/back peg behaviour

`GameState.scores: { player_one, player_two }` carries the current totals.
**`GameState.previousScores: { player_one, player_two }`** carries the score
each seat held *immediately before its most recent change*. This is what
drives the cribbage "back peg leaps over front" visual: the front peg
renders at `scores[seat]`, the back peg renders at `previousScores[seat]`.

**Every score mutation in the engine routes through a single helper:**

```ts
// engine/applyScore.ts
export function bumpScore(state: GameState, seat: Seat, points: number): {
  state: GameState;
  newScore: number;
};
```

The helper snapshots `previousScores[seat] = scores[seat]` *before* applying
the increment. No other code path may mutate `scores[seat]` directly. Five
sites currently invoke it: the cut-nobs branch in `reduce`, the play-scoring
branch in `reduce`, the show-count branch in `reduce`, and the two
last-card-award branches in `advancePegging`.

Invariant: `0 ≤ previousScores[seat] ≤ scores[seat] ≤ 121`.

State migration: when the transport layer loads a persisted save that
predates `previousScores`, it forward-migrates by seeding
`previousScores ← scores`. The UI selector layer also carries a defensive
fallback so a malformed state can never crash the renderer.

### 5.6 Deterministic RNG — done right

```ts
// engine/reduce.ts
export function createGame(opts: { seed: number; dealer: Seat }): GameState;
```

- `GameState.rngSeed` is set once, at game creation, and never derived from
  anything mutable. It never comes from the wall clock in a render path. Solo:
  the seed is generated in an effect / explicit user action inside the local
  transport. Multiplayer: the seed is generated **server-side** at game
  creation.
- `GameState.handIndex` is an explicit integer that increments on `deal_next`.
- Per-hand sub-seeds derive from `hash(rngSeed, handIndex)` — *not* from
  `version`, *not* from the clock. Given `(rngSeed, handIndex)`, the entire
  hand — the deal *and* the cut card — is reproducible.
- `replay(seed, dealer, moves)` folds a move list through `reduce` from a
  fresh `createGame` and returns the final state. This is both a debugging
  tool and a test oracle.

### 5.7 Invariants and the property test

```ts
// engine/invariants.ts
export function assertInvariants(state: GameState): void;  // throws in dev/test only
```

`assertInvariants` checks, at minimum:

- All 52 distinct card IDs are conserved across `hands + crib + pile +
  starter + undealt`.
- Both scores are within `0..121`; `winner` is set **iff** some score ≥ 121.
- `0 ≤ previousScores[seat] ≤ scores[seat]` for both seats.
- During `phase === "pegging"`, the turn-holder has at least one card that
  fits under 31 (the §5.3 post-condition).
- `pegging.runningTotal` equals the value-sum of `pegging.pile`.
- Exactly one actor is implied by each `show_*` phase.

**The property test** is the regression net for the entire freeze class of
bug. It simulates **≥ 2000 complete games**, each driven by a chooser that
picks a random *legal* move, and asserts every game:

1. never throws,
2. has every `reduce` call return within a bounded step count,
3. reaches `phase === "complete"` with a `winner`,
4. satisfies `assertInvariants` at **every** intermediate step,
5. is **replay-stable** — `replay()` of the recorded move list reproduces the
   identical final state.

If the engine can ever deadlock, this test fails before the bug ever reaches
a player. **It must stay green without any new defensive net** when pegging
logic changes.

### 5.8 Engine rules supported

Fifteens · pairs (incl. pair royal, double pair royal) · runs (incl. runs
with duplicate ranks) · flush (hand and crib have *different* rules) · nobs ·
pegging points · go / last card · thirty-one · end-of-hand show scoring · his
heels · win at 121 · skunk detection (loser < 91).

### 5.9 Minimum scoring tests (all must pass)

`5-J-5-5` + cut `5` (J matches cut suit) = **29** · four `5`s without nobs =
**28** · representative **fifteens** cases · **runs with duplicated ranks**
(double/triple runs) · **crib flush** differs from hand flush (a 4-card flush
in the crib scores 0) · **nobs** adds 1 · **pegging pair** = 2 · **pegging
triple** (pair royal) = 6 · **pegging four-of-a-kind** = 12 · **pegging 15**
= 2 · **pegging 31** = 2.

### 5.10 Per-player view discipline

The engine `GameState` is canonical for *both* players. The UI must **never**
render the opponent's hand *during play* (`discard`, `cut`, `pegging`). All
state reaches components through `viewForSeat(state, viewerSeat)`, which
redacts the other player's cards and exposes only `opponentHandCount` /
`opponentKeepCount` outside the show phases.

**Phase-gated exception:** during `show_pone`, `show_dealer`, `show_crib`,
and `complete`, the opponent's `keep` is exposed (cribbage explicitly
requires both players to see the cards being counted for verification). The
crib is exposed during `show_crib` and `complete` only.

---

## 6. State management — one core, two transports

### 6.1 The transport interface

```ts
// state/GameTransport.ts
export interface GameTransport {
  /** Load (or create) the game and tell the store which seat the viewer holds. */
  load(): Promise<{ state: GameState; viewerSeat: Seat }>;

  /** Submit a move. The transport runs `reduce`; the server is authoritative for live games. */
  submit(move: Move): Promise<{ state: GameState }>;

  /** Subscribe to state changes. Returns an unsubscribe fn. */
  subscribe(onState: (s: GameState) => void): () => void;

  meta: { isSolo: boolean; opponentName: string };
}
```

There is **one** game-flow core — the engine's `reduce`. There are **two**
transports, and they differ only in *persistence* and in *what triggers turn
progression*:

- **`LocalTransport`** — solo. `submit` runs `reduce` locally, persists the
  snapshot to `localStorage`, and — if the result hands the turn to Brass —
  schedules the AI's move via the shared scheduler. It is the only place the
  solo game touches `localStorage` or the AI.
- **`ServerTransport`** — multiplayer. `submit` runs `reduce` optimistically
  for instant UI, then calls the `applyMoveServer` function, which runs the
  **same** `reduce` authoritatively under RLS and optimistic concurrency.
  State changes arrive through one shared poller (§6.5).

The previous build's per-mode controller hooks — which each re-implemented
game flow — do **not** exist in the rebuild.

### 6.2 The store — created empty, hydrated in an effect

```ts
// state/useGameStore.ts
type GameStoreState = {
  status: "idle" | "loading" | "ready" | "error";
  state: GameState | null;          // canonical engine state
  view: ViewerState | null;         // viewForSeat(state, viewerSeat)
  viewerSeat: Seat | null;
  error: string | null;
  init: (transport: GameTransport) => Promise<void>;
  dispatch: (move: Move) => Promise<void>;
  newGame: () => Promise<void>;
};
```

- The store is **created with `state: null`**. It is hydrated by
  `init(transport)`, which is called **inside a lifecycle effect** in the
  `GameProvider` shell.
- Because `state` is `null` during the first server render **and** the first
  client render, the server and client markup match exactly. **Hydration
  mismatch is impossible by construction** — not because it is caught, but
  because the mismatch never exists. The `/play/solo` route therefore SSRs
  normally; the previous "disable SSR for this route" band-aid is **deleted**.
- `viewForSeat` runs *inside the store* whenever raw `state` updates, so
  components only ever receive the redacted `ViewerState`.

### 6.3 The AI opponent (Brass) — driven by the transport, not by an effect

In the old build, an AI move was triggered by an effect that watched
`isOpponentTurn(state)`. Watching state to *trigger* logic is fragile — it
re-fires on every render and is prone to double-dispatch.

In the rebuild, **`LocalTransport` owns the AI.** After `LocalTransport.submit`
resolves the human's move, the transport itself checks the pure function
`isAiTurn(state)` and, if true, schedules `chooseMove` through the shared
scheduler and re-emits the result via its `subscribe` callback. **No UI
component or hook watches game state to decide when the AI moves.** The UI
only *renders* state.

### 6.4 Polling — one shared subscription

`ServerTransport` owns **exactly one** poller per `gameId`:

- It is created lazily on the first `subscribe`, **ref-counted**, and torn
  down when the last subscriber unsubscribes. Two browser tabs share one
  logical subscription per game; there is never one poller per mounted
  component.
- Poll interval: 5 seconds (Phase 1). A poll is skipped while a `submit` is
  in flight.
- The `subscribe(onState)` signature is deliberately the **realtime-channel
  shape**. Swapping the poll body for a realtime channel later is a change
  *inside* `ServerTransport` only — no caller, store slice, or component
  changes.

### 6.5 Persisted-state migration

The local transport reads from `localStorage` on `load`. **Older saves can
predate any field added later** (for example, when `previousScores` was
introduced after launch). The transport forward-migrates on read: any
missing field is filled with a safe default (`previousScores` ← `scores`).
The UI selector layer carries a one-token fallback for the same field as a
second line of defense. **No persisted save should ever crash the renderer.**

---

## 7. Backend — data model

### Tables

- **`profiles`** — `id`, `display_name`, `avatar_url`, `is_anonymous`, `created_at`.
- **`games`** — `id`, `status` (`waiting` / `playing` / `complete` / `abandoned`),
  `created_by`, `dealer_seat`, `current_phase`, `scores`, `winner`, timestamps.
- **`game_players`** — `id`, `game_id`, `user_id`, `seat` (`player_one` /
  `player_two`), `joined_at`. Unique: `(game_id, seat)`, `(game_id, user_id)`.
- **`game_state`** — `id`, `game_id`, `snapshot` (jsonb — the engine
  `GameState`), **`version`** (int — optimistic-concurrency token; **lives
  here, not in the engine**), `updated_at`.
- **`moves`** — `id`, `game_id`, `by_user_id`, `action_type`, `payload`
  (jsonb), `version_before`, `version_after`, `client_move_id` (idempotency
  key), `applied_at`.
- **`game_invites`** — `id`, `game_id`, `token` (unique), `created_by`,
  `created_at`, `expires_at`, `used_at`, `used_by`.

### Row-level security

- A `is_game_member(game_id, user_id)` SQL helper.
- Every game-related table is locked to its members. Profiles are readable
  by anyone.
- `games_touch_updated_at` and `game_state_touch_updated_at` triggers.

### Server-side writer — `server/games.ts`

`server/games.ts` is the **only** writer to game state in the database.
Server actions:

- Validate the caller's identity against the caller's `game_players.seat`
  before any mutation.
- Run move payloads through schema validation, then through the engine's
  **`reduce`** (the same function the client uses optimistically).
- Use **optimistic concurrency on `game_state.version`**: a move carries
  `expectedVersion`; if the row has moved on, the action returns a
  version-conflict and the client re-syncs from the latest snapshot.
- Use `moves.client_move_id` for idempotency so a retried submit cannot
  double-apply.

### Capability flag — offline is a first-class path

```ts
// lib/backend/config.ts
export function hasBackend(): boolean; // true iff backend env vars are set
```

`hasBackend()` is checked at **every** backend boundary (client, server,
middleware). When it is `false`, the app selects `LocalTransport` and runs
fully offline — the marketing landing, the dashboard preview, and the
complete solo game vs Brass all work. **Offline is a selected transport,
not a caught exception.** No code path *throws* because an env var is missing.

---

## 8. Process & runtime stability

The previous build leaked timers and spawned per-component pollers; sessions
left runaway Node processes behind. The rebuild treats this as an
architectural concern.

- **The shared scheduler.** `lib/scheduler.ts` is the single owner of raw
  `setTimeout` / `setInterval` outside explicitly-reviewed hooks. It exposes
  `schedule(fn, ms) → cancelToken`; every deferred action (the AI think-delay,
  the idle-hint timeout, scoring-flash auto-dismiss) goes through it and is
  cancellable.
- **No bare `setInterval` / `setTimeout` in a component body — ever.** This
  is enforced at lint time.
- **One poller per game**, ref-counted (§6.4).
- **One dev server.** The dev server is foreground, started by a human, never
  auto-spawned, and never run detached. Tests and builds are **one-shot**
  (`vitest run`, `next build`) — no watch mode left running. Full process
  discipline is in `CLAUDE.md` §3; it is mandatory for AI-assisted sessions.

---

## 9. Layout architecture — overview

The deep specification lives in `POLISH.md` §3–§9. This section is the
quick-orientation summary so a reader of the README knows the shape before
they open POLISH.

### The page

```text
┌─────────────────────────────────────┐
│  Header strip                       │  ~32 px — phase chip + meta line
├─────────────────────────────────────┤
│                                     │
│       CRIBBAGE BOARD                │  ~240 px — score rails + serpentine track
│                                     │
├─────────────────────────────────────┤
│                                     │
│       FELT PANEL                    │  flex-1, min 420 px, max min(640, 100dvh-280)
│                                     │
│       (always the same grid:        │
│        Stage / Hand / Action)       │
│                                     │
└─────────────────────────────────────┘
```

Below the felt's cap on tall screens: warm walnut-grain tabletop continues to
the viewport edge (the body's wood-grain background paints there).

### The felt's internal grid (the architectural backbone)

```text
┌──────────────────────────────────────────┐
│  SurfaceHeader  (~40 px — italic label)  │
├──────────────────────────────────────────┤
│                                          │
│  STAGE (1fr, min 180 px, overflow ↯)    │  ← only this varies per phase
│                                          │
├── 1px wood-divider ──────────────────────┤
│  HAND   (96 px reserved, always)         │  ← HandRow or empty
├── 1px wood-divider ──────────────────────┤
│  ACTION (60 px, right-aligned)  [Action] │  ← surface action button only
└──────────────────────────────────────────┘
```

Every phase composes through a single shared `SurfaceLayout` primitive that
*reifies* this grid. Phases pass three slots (`stage`, `hand`, `action`);
they never own their own root grid.

**In-Stage overlays scope to the Stage zone**, not the felt. The pegging
score flash (`PeggingScoreFlash`) covers only the central play region; the
SurfaceHeader, HandRow slot, and Action button stay visible underneath. The
show-count review (`ShowReviewOverlay`) is the **one documented exception**
— it is a deliberate full-viewport modal because the count is a ceremonial
moment that earns a real modal (see `CLAUDE.md` INV-12 exception).

**HandRow zone is always reserved.** On phases without a viewer hand (Cut,
Complete, opponent-show), the 96-px slot stays empty; the layout never
shifts.

**The felt has explicit min/max heights.** It fills remaining viewport up to
its cap so on big screens it doesn't stretch absurdly; below the cap, the
wood-grain table continues.

**`AppShell` is the persistent top nav** on every page. It carries the
`WordMark`, navigation links, a backend-aware sign-in / **Offline**
indicator (via `hasBackend()`), and the `SettingsButton`. All meta UI
(settings, profile, sign-in) lives here — never inside the felt's Action
zone.

Visual material language (walnut grain, felt fuzz, brushed brass, ivory paper
cards, laurel ornaments, engraved typography) lives in `POLISH.md`.

---

## 10. Local development setup

### Prerequisites

A current LTS version of the chosen runtime; the chosen package manager.

### Scaffold

Create a new project using the framework's standard scaffold command. Add the
dependencies the capability table in §3 requires. Initialize the UI primitive
library if used.

### Environment

`.env.local` (never committed):

```bash
NEXT_PUBLIC_BACKEND_URL=
NEXT_PUBLIC_BACKEND_ANON_KEY=
```

(Variable names are illustrative; use whatever the backend platform requires.)

### Path A — offline (no backend)

Leave the env vars blank. `hasBackend()` is `false`, the app selects
`LocalTransport`, and you get the marketing landing, the dashboard preview,
and a fully playable solo game vs **Brass**. State persists in `localStorage`.

```bash
npm install
cp .env.example .env.local   # leave keys blank
npm run dev                  # ONE dev server, foreground
```

### Path B — full multiplayer (with backend)

1. Create the backend project.
2. Run `backend/migrations/0001_initial.sql` in the SQL editor.
3. Enable Anonymous sign-ins.
4. Copy the project URL and anon key into `.env.local`.
5. Restart `npm run dev`. The new-game / invite flow now works end-to-end.

### Verify the install

Run **one-shot**, foreground, one at a time:

```bash
npm run lint
npm run typecheck
npm test          # one-shot; NOT watch mode
npm run build
```

### Two-browser multiplayer smoke test

Browser A: open the new-game flow, sign in, copy the invite link. Browser B
(incognito): open the link, join with a different display name. Play a hand
— both screens reflect within ~5 seconds.

---

## 11. Deployment

1. Push to source control.
2. Provision the backend project; run `0001_initial.sql`; enable anonymous
   sign-ins.
3. Add backend env vars to the hosting platform.
4. Deploy.
5. Whitelist the auth callback URL on the backend.
6. Smoke test: anonymous sign-in → create game → copy invite → open in
   incognito → accept → play one hand.
7. Invite 2–5 trusted testers; watch where they get confused.

---

## 12. Reading order for a fresh build

1. **This file** — understand the product, the layering, the engine
   contract, the data model, the build steps.
2. **`CLAUDE.md`** — internalise the non-negotiable architecture invariants
   (engine + layout) and the process discipline *before* writing code. Every
   rule there exists to prevent a specific bug class that sank the previous
   build.
3. **`POLISH.md`** — the layout architecture (the felt grid) and the visual
   material language. Build the UI to it.

Then build bottom-up:

`engine/` first (with its tests green, including the property test) →
`state/` (store + transports) → `lib/board/geometry.ts` (with its test) →
**layout primitives** (`SurfaceLayout`, `SurfaceHeader`, `ActionButton`,
`SettingsButton`, `SettingsOverlay`, `BoardCornerScroll`, `LaurelBadge`,
`PlayingCard`, `CardBack`) →
**board components** (`CribbageBoard`, `BoardChannel`, `BoardOrnaments`,
`BoardPegs`, `Peg`, `ScoreRail`) →
**game shells** (`AppShell`, `GameStage`, `HeaderStrip` + `PhaseChip`,
`overlays/PeggingScoreFlash`, `overlays/ShowReviewOverlay`) →
**surfaces** (Discard, Cut, Pegging, Show, Complete) → routes →
backend wiring.
