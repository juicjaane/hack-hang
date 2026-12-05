# ALLOCATION (1-hour build)

> **A0 is DONE** (built and verified by the coordinator, tagged `base-v1`). All three agents start at minute 0 from `base-v1`; Agent A starts at A1. Ignore A0 build and pre-work instructions.

## Rules

- Build your items in order, one at a time.
- Edit only the paths you own (CONTRACTS §2). Code crosses branches only through `src/seams/*`.
- An item is done when `npm run typecheck && npm run build` pass and you have clicked through your part of the demo. Then commit it as `[A2] summary` and push.
- Use real APIs first. Add a fallback only where a missing key or a network failure would break the demo.
- For a contract change, message the coordinator. Never edit BASE files yourself.

## Branches

| Branch | Theme | Never-cut items |
|---|---|---|
| `agent-a/platform-profile` | Base scaffold, inputs (onboarding, screenshot, Google sign-in and Calendar, Canvas ICS), load meter | A1 onboarding, A2 screenshot trigger |
| `agent-b/engine` | Week view, rebalancer (rules, then Opus), diff and Accept | B2 diff |
| `agent-c/opportunities-community` | Real lab and paper data, matches, outreach, TA fit, study group | C1 research matches |

Role D's work is redistributed:

| Role D work | Goes to |
|---|---|
| Onboarding and the profile card | A1 |
| Screenshot flow | A2 |
| Community glimpse | C4 |
| Meal swap and gym move | B3 |
| Pitch, slides, video | humans |

Not built: wellbeing (only a static nudge line on Today), finance, course insight, registration, recruiting circles, Gmail, RLS or consent tables, export/delete, and any automated tests beyond typecheck.

## Agent A: `agent-a/platform-profile`

### A0. Base (about 8 min, on `integration`)

- **Build:** everything in CONTRACTS §1 to §7, with stub pages that show fixture data.
- **Accept when:** the build passes, and Simulate (the ingest stub) then `/week?rebalance=<id>` lists 6 changes.
- **Finish:** push, then tag `base-v1`.
- **If A stops here:** a clickable shell with the canned climax.

### A1. Onboarding chat and "How I see you" card (NEVER CUT, about 10 min)

- **Build:** `/onboarding` is a real Sonnet chat with a strict `save_profile_fact` tool. It asks one question at a time and is done after 4 answers.
- **Fallback:** keyword parsing of the 4 scripted answers:
  1. "night owl, up at 10, asleep at 2"
  2. "deep work at Gates 9 to 11pm"
  3. "push Mon, pull Tue, legs Thu, full Sat"
  4. "Thai or Korean, about $60 a week"
- `/profile` shows the facts as a card, each with a stated or learned chip.
- **Accept when:** after Reset to onboarding and the 4 answers, the card shows Night owl, Gates 9-11pm, Legs on Thursday, Thai and $60.

### A2. Screenshot to tracker card to rebalance (NEVER CUT, about 10 min)

- **Build:**
  - The prop `public/demo/jane-street-oa.png`: a mock OA invite marked "DEMO MOCK".
  - A dropzone on `/tracker` that posts to `/api/a/screenshot`.
  - The route sends the image to **real Sonnet vision** with a strict tool `{company, role, stage, deadline}`. It then creates the Application (OA column), calls `upsertFromSource` with the OA and prep tasks, and redirects to `/week?rebalance=<id>`.
- **Fallback:** the fixture extraction, but only when the file hash equals the prop's hash. Any other file without a key shows "Add manually".
- **Accept when:** dropping the prop shows the Jane Street card, then the diff. With a key, a different real screenshot extracts its own fields.

### A3. Google sign-in and Calendar read (about 10 min)

- **Build:**
  - `src/auth.ts`: Auth.js v5, Google provider, JWT sessions, no DB.
    - Scopes: `openid email profile https://www.googleapis.com/auth/calendar.readonly`.
    - Keep `access_token` in the JWT.
  - `/login`: "Sign in with Google" and "Continue as Maya (demo)".
  - `/connections`: an "Import Google Calendar" button that GETs the primary calendar's events for the demo week and stores them as fixed `gcal` events. It is read-only.
- **Accept when:** a Google test user's events show on `/week`, and Maya mode still works with no Google env.

### A4. Canvas ICS import and the Today load meter (about 8 min)

- **Build:**
  - `/connections`: a Canvas ICS URL field. The server fetches and parses it with node-ical, then calls `upsertFromSource` once with the assignments.
  - `/today`: today's items, the meter "62 / 67 h · tight", and one static gentle nudge line.
- **Accept when:** a real ICS URL creates tasks, and the meter shows tight.

**A cut order:** cut A4 first, then A3 (keep the Maya button). Never cut A1 or A2.

## Agent B: `agent-b/engine`

Pre-work while A builds base: write the placer and rules in `src/modules/b/` (untracked), then branch from `base-v1`.

### B1. Week view (about 8 min)

- **Build:** `/week` is a FullCalendar timeGrid on the demo week (America/New_York). It renders every store event from any source, colored by domain, with partner names shown.
- **Accept when:** the fixture, gcal and community items all appear at their times.

### B2. Diff panel and Accept (NEVER CUT, about 10 min)

- **Build:**
  - On `?rebalance=<id>`, a side panel lists the changes grouped by domain, each with before → after, its reason and a checkbox.
  - The calendar shows ghost previews of the proposed changes.
  - "Accept all" and "Accept selected" call `acceptRebalance` through `/api/b/accept`.
  - A "Simulate OA" button calls `upsertFromSource` with the two OA tasks, so B can be demoed alone.
- **Accept when:** after Accept all, Legs is Fri 17:30, Malloc is Thu 21:00 at Gates with Priya and Leo, and Discord is Sat 20:00.

### B3. Rules rebalancer (about 10 min)

- **Build:** replace the stub with deterministic rules, applied in this order:
  1. Place new tasks in free slots inside wake and sleep, before their due time.
  2. On the clash day, move gym to the next day.
  3. Swap cooking for the 25-min Thai prep.
  4. Move an overlapping social event to Saturday, same time.
  5. Move the course block into the deep-work window, with partners from `findPartners`.
- **Validator:** no overlap with fixed events, and nothing ends after its deadline.
- **Accept when:** the demo trigger yields the same 6 IDs and after-slots as `DEMO_REBALANCE`.

### B4. Opus planner agent (about 12 min)

- **Build:**
  - **Real Opus** reviews the rules draft against the profile, using strict tools `move_block`, `add_block`, `drop_or_defer` and `find_partners`.
  - It writes one human sentence per change.
  - The validator reverts bad moves. If the call fails, the B3 output is used.
  - `what_if` dry run: returns the conflicts and persists nothing.
- **Accept when:** with a key, there are at least 4 changes across at least 3 domains, the reasons are written by Opus, and the validator passes.

**B cut order:** cut B4 first (B3 carries the demo), then B3 (the stub carries it). Never cut B2.

## Agent C: `agent-c/opportunities-community`

Pre-work while A builds base: write `scripts/fetch-opportunities.ts` and `src/modules/c/` (untracked).

### C1. Real data and research matches (NEVER CUT, about 15 min)

- **Build the fetch script:**
  1. Fetch 4 to 6 real public CMU systems faculty or lab pages with cheerio, and keep each `sourceUrl`.
  2. Have Sonnet extract the summary, people and level hints, leaving a field null when unsure.
  3. Get recent papers from OpenAlex (authors search, then works). Semantic Scholar is the backup. Neither needs a key.
  4. Write `src/fixtures/opportunities.json` with no emails, and commit it.
- **Build `/research`:**
  - Sonnet ranks the labs for Maya and shows the top 3.
  - Each reason must quote a paper title from that lab. Any other title is replaced by a template.
  - Each card shows the paper link, the source link and the fetch date.
  - Fallback: a keyword score.
- **Accept when:** 3 real labs show, each with a real paper title and URL.

### C2. Badge, warm path, outreach draft (about 10 min)

- **Build:**
  - Level badge: "Undergrad OK" when the page mentions undergrads, else "Ask".
  - Warm-path chips: a shared "Penn State" alma mater, a co-author, or a PhD contact.
  - "Draft email": real Sonnet writes at most 120 words quoting the paper. It has a Copy button and never sends.
- **Accept when:** the draft is 120 words or fewer and contains the paper title.

### C3. TA fit (about 7 min)

- **Build:**
  - `/ta` lists `ta_15122` plus 2 others.
  - Each listing shows its conflicts with fixed events, "+8 h/wk", and `loadCheck(8)` (70/67, over).
  - "Preview my week" calls `triggerRebalance` with `what_if` and dryRun.
- **Accept when:** 15-122 shows "Fits · +8 h/wk".

### C4. Community glimpse (about 8 min)

- **Build:**
  - `/community` shows the 15-213 cohort and the invite "Priya and Leo work at Gates around 9pm Thursday. Join them?"
  - Accept adds them as partners to an existing Thursday 15-213 block if one is there, otherwise it adds a group event. It must never double-book.
  - Replace `findPartners` with a real version that scores by section and place.
- **Accept when:** `/week` shows the partners and has no overlap.

**C cut order:** cut C4 first, then C3, then C2. Never cut C1.

## Human tasks

1. Put `ANTHROPIC_API_KEY`, `AUTH_SECRET`, `AUTH_GOOGLE_ID` and `AUTH_GOOGLE_SECRET` into each machine's `.env.local`.
   - The Google OAuth client runs in testing mode with test users and the calendar.readonly scope.
   - Deadline: minute 8.
2. Have a real Canvas ICS URL ready for the demo.
3. Name the Integrator (the coordinator or one human).
4. Run the rehearsal.
5. Prepare slides and the pitch. Finance and course insight appear only as slides.
6. Record a backup video if time allows.
