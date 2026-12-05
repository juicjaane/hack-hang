# CONTRACTS (1-hour build): frozen on the base commit

> **Base is built.** `src/lib`, `src/seams`, `src/fixtures/maya.ts` and stub pages exist. Next `cacheComponents` is OFF; keep `export const dynamic = 'force-dynamic'` on pages that read the store. `/tracker` has a base "Simulate OA" server action.

**Scope rule:** build only what the 3-minute demo in `docs/BUILD_PLAN.md` shows.

**Stack:**
- One Next.js 16.5 app (App Router, `src/`, Tailwind 4, FullCalendar), npm.
- A local JSON file store. No Supabase, migrations or Docker.
- Scripts are TypeScript, run with Node 26 directly (`node scripts/x.ts`).

**The repo is PUBLIC:**
- No secrets in any committed file; they live only in `.env.local`, which is gitignored.
- No email addresses in committed files.
- `AGENTS.md` (written by `next dev`) says Next 16 has breaking changes. Read `node_modules/next/dist/docs/` before using unfamiliar APIs.

## 1. Base scaffold (Agent A, about 8 minutes, then tag `base-v1`)

The scaffold and these dependencies already exist: `@anthropic-ai/sdk`, the FullCalendar packages (react, core, timegrid, interaction), `next-auth@beta`, `node-ical`, `cheerio`, `zod`.

A0 adds the following and nothing else:
- the §4 libs
- the fixture
- the seam stubs
- the stub pages
- Nav
- the reset route
- `.env.example`
- the `.gitignore` entries `data/` and `.env.local`

**Gate:** `npm run typecheck && npm run build`, plus a click-through of the demo path. There is no lint, Playwright or pytest gate.

## 2. Files and owners (every path has exactly one owner)

| Path | Owner |
|---|---|
| package.json, package-lock.json, configs, `.env.example`, `.gitignore`, AGENTS.md | BASE |
| `src/lib/types.ts`, `src/lib/store.ts`, `src/lib/claude.ts`, `src/lib/clock.ts` | BASE |
| `src/fixtures/maya.ts` (canonical fixture, §7) | BASE |
| `src/app/layout.tsx`, `src/app/page.tsx` (redirects to `/today`), `src/app/globals.css`, `src/components/Nav.tsx`, `src/app/api/demo/reset/route.ts` | BASE |
| `src/auth.ts`, `src/app/api/auth/[...nextauth]/route.ts`, `src/app/login/**` | A |
| `src/seams/ingest.ts`, `src/seams/profile.ts`, `src/seams/load.ts` | A |
| `src/app/{today,onboarding,profile,tracker,connections}/**`, `src/app/api/a/**`, `src/modules/a/**`, `public/demo/**` | A |
| `src/seams/rebalance.ts`, `src/app/week/**`, `src/app/api/b/**`, `src/modules/b/**` | B |
| `src/seams/partners.ts`, `src/app/{research,ta,community}/**`, `src/app/api/c/**`, `src/modules/c/**` | C |
| `scripts/fetch-opportunities.ts`, `src/fixtures/opportunities.json` | C |

**Rules:**
- Code crosses branches **only** through `src/seams/*` and BASE files.
- A seam's owner changes its body, never its signature.
- A0 creates every seam and page as a stub. From then on, the owner listed above owns it.
- A0 does NOT create `src/modules/b`, `src/modules/c` or `scripts/`. B and C pre-write those while A builds base.

## 3. Env (`.env.example`, names only)

| Name | Purpose |
|---|---|
| `ANTHROPIC_API_KEY` | Live AI. If it is missing, calls fall back. |
| `AUTH_SECRET`, `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET` | Google sign-in. Redirect URI: `http://localhost:3000/api/auth/callback/google` |
| `DEMO_NOW` | Defaults to `2026-12-08T09:00:00-05:00` |

## 4. Shared code (`src/lib/*`, BASE): exact signatures

```ts
// types.ts
export type Domain = 'academics'|'recruiting'|'health'|'social'|'research';
export type Iso = string; // ISO with offset, America/New_York (-05:00)
export type Src = 'fixture'|'gcal'|'canvas'|'screenshot'|'rebalancer'|'community';
export interface Event { id: string; title: string; domain: Domain; start: Iso; end: Iso; place?: string;
  flexibility: 'fixed'|'movable'; source: Src; partners?: string[]; taskId?: string }
export interface Task { id: string; title: string; domain: Domain; dueAt: Iso; estMinutes: number;
  priority: 1|2|3|4|5; source: Src; externalId: string; courseCode?: string }
export interface Profile { wake: string; sleep: string; chronotype: string;
  deepWork: { place: string; start: string; end: string }; gym: Record<string, { type: string; start: string }>;
  cuisines: string[]; foodBudget: number; interests: string[]; priorUniversity: string;
  level: 'undergrad'; units: number; extraHours: number }
export interface ProfileFact { key: string; label: string; source: 'stated'|'learned' }
export interface Application { id: string; company: string; role: string;
  stage: 'saved'|'applied'|'oa'|'interview'|'offer'|'rejected'; deadline?: Iso }
export interface Change { id: string; kind: 'add'|'move'|'replace'|'drop'; domain: Domain;
  targetId: string | null; title: string; before?: { start: Iso; end: Iso };
  after?: { start: Iso; end: Iso; place?: string; partners?: string[]; title?: string }; reason: string }
export interface Rebalance { id: string; trigger: string; changes: Change[]; explanation: string;
  status: 'proposed'|'accepted'|'preview'; engine: 'stub'|'rules'|'claude' }
export interface Lab { id: string; name: string; pi: string; url: string; summary: string; levels: string[];
  people: { name: string; role: 'faculty'|'phd'; almaMaters?: string[]; url?: string }[];
  papers: { title: string; year: number; url: string }[]; sourceUrl: string; fetchedAt: Iso }
export interface Classmate { id: string; name: string; course: string; section: string; place: string;
  windows: { start: Iso; end: Iso }[] }
export interface TaOpening { id: string; course: string; hoursPerWeek: number;
  meetings: { start: Iso; end: Iso; label: string }[]; duties: string[]; pay: string }
export interface Store { profile: Profile; facts: ProfileFact[]; events: Event[]; tasks: Task[];
  applications: Application[]; rebalances: Rebalance[]; labs: Lab[]; classmates: Classmate[];
  ta: TaOpening[]; connections: Record<string, string> }

// store.ts: file data/store.json (gitignored), seeded from maya.ts + opportunities.json on first read
export function readStore(): Store;
export function writeStore(mutate: (s: Store) => void): Store;
export function resetStore(mode?: 'full'|'pre_onboarding'): Store; // pre_onboarding: facts = [] except the learned one

// claude.ts
export const MODELS = { opus: 'claude-opus-5-5', sonnet: 'claude-sonnet-5-5', haiku: 'claude-haiku-5-5' } as const;
export async function callClaude<T>(a: { model: keyof typeof MODELS; system: string;
  messages: Anthropic.MessageParam[]; tools?: Anthropic.Tool[]; maxTokens?: number;
  parse: (m: Anthropic.Message) => T; fallback: () => T }): Promise<{ value: T; live: boolean }>;
// No key, an error, stop_reason 'refusal', a parse throw or a 45 s timeout all return fallback().
// Sends thinking {type:'adaptive'}, output_config {effort:'medium'}, and cache_control on the system prompt.
// tool_choice is ALWAYS 'auto' (forced tool_choice returns 400 on these models). Tools use strict schemas.
// No assistant prefill. Never logs prompts.

// clock.ts
export function now(): Date; // DEMO_NOW
```

## 5. Seams (`src/seams/*`): the stub is on base, then the owner replaces the body

```ts
// ingest.ts (A). Stub is already real.
export async function upsertFromSource(items: Omit<Task,'id'>[]):
  Promise<{ taskIds: string[]; rebalanceId: string | null }>;
// id = 'task_' + externalId, so repeated calls are idempotent.
// If any new task is due within 7 days of now(), it calls triggerRebalance({kind:'new_task', taskIds}) once.

// profile.ts (A)
export function getProfile(): Profile;
export function saveProfileFact(f: ProfileFact, patch?: Partial<Profile>): void;

// load.ts (A)
export function loadCheck(extra = 0): { required: number; available: number; status: 'ok'|'tight'|'over' };
// required = profile.units + profile.extraHours + extra
// available = 7*(16-5) - 4 (gym) - 6 (social) = 67
// status: ok <= 0.85, tight <= 1.0, else over. Maya: 62/67 tight; extra 8 -> 70/67 over.

// rebalance.ts (B)
export async function triggerRebalance(t: { kind: 'new_task'|'what_if'; taskIds?: string[]; addEvents?: Event[] },
  o?: { dryRun?: boolean }): Promise<Rebalance>;
export async function acceptRebalance(id: string, changeIds?: string[]): Promise<Rebalance>;
// Stub: new_task returns a copy of DEMO_REBALANCE (persisted). what_if returns status 'preview' with one add
// per event; conflicts with fixed events are listed in the explanation; nothing is persisted.
// Accept applies move/add/replace/drop to store events.

// partners.ts (C)
export function findPartners(course: string, window: { start: Iso; end: Iso }): Classmate[];
// Stub: classmates in the course whose window covers the requested one.
// For 15-213, Thu 12-10 21:00-23:00 it returns [priya, leo].
```

**Change-ID rule (every engine):**
- The six `DEMO_REBALANCE` ids below are always used for those targets.
- Any other change gets `chg_<kind>_<targetId or taskId>`.

## 6. Pages and nav (`Nav.tsx` is BASE)

| Nav item | Route | Owner |
|---|---|---|
| Today | `/today` | A |
| Week | `/week` (with `?rebalance=<id>` it shows the diff) | B |
| Tracker | `/tracker` | A |
| Research | `/research` | C |
| TA | `/ta` | C |
| Community | `/community` | C |
| Profile | `/profile` | A |
| Connections | `/connections` | A |

`/onboarding` and `/login` are not in the nav; both belong to A.

The header has two buttons:
- **Reset demo:** POST `/api/demo/reset` `{mode:'full'}`.
- **Reset to onboarding:** `{mode:'pre_onboarding'}`.

## 7. Canonical fixture (`src/fixtures/maya.ts`, BASE)

The demo week is **Mon 2026-12-07 to Sun 2026-12-13** (Thu = 12-10). `DEMO_NOW` is Tue 09:00. All times use `-05:00`. Every person is fictional except real lab and paper data.

**Maya:** undergrad, SCS CS, year 2, prior university "Penn State".
- Wake 10:00, sleep 02:00, night owl.
- Deep work at Gates 21:00-23:00.
- Gym: Mon push 18:00, Tue pull 18:00, **Thu legs 17:30**, Sat full 12:00.
- Cuisines thai and korean; $60/week on food.
- Interests: storage, distributed systems, operating systems.
- 56 units; extraHours 6.

**Courses (fixed events, from these meetings):**

| Course | Units | Section | Meetings |
|---|---|---|---|
| 15-213 | 12 | C | TU, TH 14:00-15:20 |
| 15-251 | 12 | | MO, WE 13:00-14:20 |
| 21-241 | 11 | | MO, WE, FR 11:00-11:50 |
| 10-301 | 12 | | MO, WE 16:00-17:20 |
| 76-101 | 9 | | TU, TH 12:00-13:20 |

Maya took 15-122 earlier (grade A).

**Movable events:**

| id | What | When |
|---|---|---|
| `evt_gym_push_mon` | push | Mon 18-19 |
| `evt_gym_pull_tue` | pull | Tue 18-19 |
| `evt_gym_legs_thu` | legs | Thu 17:30-18:30 |
| `evt_gym_full_sat` | full | Sat 12-13 |
| `evt_cook_thu` | Cook dinner | Thu 18:30-19:30 |
| `evt_discord_thu` | 15-213 Discord game night (social) | Thu 20:00-21:00 |
| `blk_malloc_thu` | 15-213 Malloc Lab, Sorrells | Thu 15:30-17:30 |

`blk_malloc_thu` has `taskId` `task_15213_malloc`.

**Tasks:**

| id | Due |
|---|---|
| `task_15213_malloc` | Thu 23:59 |
| `task_15251_hw10` | Fri 22:00 |

**Applications:** Citadel (applied), Two Sigma (interview).

**Facts:**
- Night owl
- Deep work at Gates 9-11pm
- Legs on Thursday
- Loves Thai
- $60/week on food
- Learned: "Submits 15-213 labs 11pm-1am"

**Classmates:**

| id | Name | Course and section | Window |
|---|---|---|---|
| `classmate_priya` | Priya S. | 15-213 C | Thu 20:30-23:30, Gates |
| `classmate_leo` | Leo M. | 15-213 C | Thu 21:00-23:00, Gates |
| `classmate_sam` | Sam K. | 15-213 A | Thu 15:00-17:00, Hunt |

**TA:** `ta_15122` (8 h/wk, meetings Wed 18:30-19:20 and Fri 15:00-17:00, which fits with 0 conflicts) and `ta_15213` (meets TU 14:30, which conflicts).

**Screenshot result:** Jane Street, Software Engineer Intern, stage `oa`, deadline Thu 23:59. Ingest creates:
- `task_janestreet_oa`: 90 min, priority 5
- `task_janestreet_oa_prep`: 60 min, due Thu 19:00

**`DEMO_REBALANCE`:**

| Change id | Kind | Domain | Change |
|---|---|---|---|
| `chg_oa_prep_add` | add | recruiting | Thu 15:30-16:30, Sorrells |
| `chg_oa_add` | add | recruiting | Thu 19:00-20:30, home |
| `chg_malloc_move` | move | academics | `blk_malloc_thu` to Thu 21:00-23:00, Gates, partners Priya and Leo |
| `chg_legs_move` | move | health | to Fri 17:30-18:30 |
| `chg_meal_replace` | replace | health | `evt_cook_thu` to Thu 18:00-18:25, "25-min Thai meal prep" |
| `chg_discord_move` | move | social | to Sat 20:00-21:00 |

Each change has a one-line reason.

**Labs:** `src/fixtures/opportunities.json` (owned by C) holds real CMU labs fetched with source URLs. It is `[]` on base.
