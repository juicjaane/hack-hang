# Status: Agent C (`agent-c/opportunities-community`)

| item | state | rounds | commit | notes |
|---|---|---|---|---|
| C1 Real data and research matches | ACCEPTED (demo) | 1 | See branch history | Four sourced CMU profiles, verified author affiliation/name, real papers, ranking and fallback; Codex critic accepted. |
| C2 Badge, warm path, outreach draft | ACCEPTED (demo) | 1 | See branch history | Conservative Ask badges, one independently sourced PhD contact, bounded drafts and tested clipboard. |
| C3 TA fit | ACCEPTED (demo) | 1 | See branch history | Three roles, lecture conflicts, separate overload warning, non-persistent previews. |
| C4 Community glimpse | ACCEPTED (demo) | 1 | See branch history | Availability and collision checks, idempotent join, stable Priya/Leo ordering. |

## Integration handoff

- All edits are C-owned; shared types, dependency files and A/B implementations are unchanged. `origin/integration` matched the starting base at final fetch.
- Typecheck and production build pass. Headless Chrome verified research fallback, draft copy, all three TA previews without writes, community rejection before the evening move, successful join after the move, repeat join, mobile widths and no browser errors.
- Additional API checks: malformed IDs, missing roles, draft limits for all four profiles, missing-block creation, repeated joins and rejection of overlaps with movable events.
- Codex independent critic: ACCEPT; user approved Codex because the prescribed Sonnet reviewer was unauthenticated. Minor identity and template-length notes were tightened afterward.
- No `.env.local` / Anthropic key was available. Live Sonnet extraction, ranking and drafting remain unverified; offline paths work. Configure the existing ANTHROPIC_API_KEY environment variable and run `node --env-file=.env.local scripts/check-claude.mjs`, then exercise Personalize matches and Draft email.
- Run `node --env-file-if-exists=.env.local scripts/fetch-opportunities.ts` with Node 26 to refresh data. Restart/rebuild after a fixture refresh, then Reset demo. Refresh writes atomically only after all four profiles succeed.
- Extraction validates exact summary excerpts. People and eligibility remain conservatively curated: empty levels means unknown, never an invented undergrad opening; a verified student contact is not a guaranteed introduction. No fabricated Penn State connection.
- Main demo paper links use author-hosted copies where publisher pages block automated requests. Other DOI links may show publisher access/bot gates.

## Required Agent B integration follow-up

`acceptRebalance` currently permits invalid partial acceptance and marks the entire proposal accepted after a subset. Before merged-product acceptance:
1. Validate the resulting calendar against ALL events, including movable events, after selecting changes.
2. Reject or group dependent changes (OA prep requires moving the Malloc block; the OA requires moving dinner/game night).
3. Keep unapplied changes pending, or explicitly close a partial proposal with a clear UI; reject stale proposals.

This is B-owned code and was deliberately left untouched. C joins already reject overlaps and unavailable partners. After integration, rehearse Reset -> Simulate OA -> B Accept all -> Community Join -> Week and verify Priya S./Leo M. once with no duplicate block. The local check simulated the canonical moved Malloc block because the base Week page has no Accept UI.

The broader Supabase/production plan is not the execution scope. Follow docs/agents/AGENT_C.md over the older schedule. Local JSON remains a single-user demo store.
