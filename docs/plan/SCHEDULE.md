# SCHEDULE (60 minutes)

> **A0 is DONE.** The 0-8 min row is already complete: B and C start B1 and C1 at minute 0, A starts A1. Everyone keeps the later gate times (28, 46, 55).

## Timeline

| Min | A | B | C | Integrator / humans |
|---|---|---|---|---|
| 0-8 | A0 base on `integration`, then push and tag `base-v1` | pre-write `src/modules/b/` (untracked) | pre-write `scripts/` and `src/modules/c/` (untracked) | keys into `.env.local` on every machine |
| 8 | branch from `base-v1` (`git fetch && git checkout -b <branch> base-v1`) | same | same | |
| 8-18 | A1 onboarding | B1 week (8-16) | C1 data and matches (8-23) | |
| 18-28 | A2 screenshot | B2 diff (16-26) | C1, then C2 (23-33) | |
| **28** | **G1 mid-merge:** push your last green commit | same | same | merge A → B → C, build, push |
| 28-38 | A3 Google sign-in and Calendar | B3 rules (28-38) | C2, then C3 (33-40) | after G1, agents run `git merge origin/integration` |
| 38-46 | A4 Canvas and meter | B4 Opus (38-46) | C4 community (40-46) | |
| **46** | **Feature freeze:** push your last green commit and say its SHA | same | same | |
| 46-55 | fixes only, on request | same | same | final merge A → B → C, build, click-through |
| 55-60 | stop | stop | stop | two rehearsals of the 3-minute demo |

## Merge (Integrator only)

```
git checkout integration && git pull
git merge --no-ff origin/agent-a/platform-profile && npm run typecheck && npm run build
git merge --no-ff origin/agent-b/engine && npm run typecheck && npm run build
git merge --no-ff origin/agent-c/opportunities-community && npm run typecheck && npm run build
git push
```

- The paths are disjoint, so a conflict means someone edited a path they don't own. Keep the owner's version.
- If a merge breaks the build, run `git reset --hard HEAD~1` and merge that agent's last green SHA instead.

## Merged acceptance (one click-through of the demo script)

1. Reset to onboarding, then "Continue as Maya" (or Google sign-in). Answer the 4 questions on `/onboarding`. On `/profile`, check for Night owl, Gates 9-11pm, Legs on Thursday, Thai and $60.
2. On `/tracker`, drop the prop. The Jane Street card appears in OA. On `/week?rebalance`, check for at least 4 changes across at least 3 domains, each with a reason. Accept all. Then check:
   - Legs is Fri 17:30.
   - Malloc is Thu 21:00 at Gates with Priya and Leo.
   - Discord is Sat 20:00.
   - Nothing overlaps.
3. On `/research`, check for 3 real labs, each with a real paper, a source link, a badge and a warm path. Draft email gives at most 120 words and quotes the paper.
4. On `/ta`, 15-122 shows "Fits · +8 h/wk". On `/community`, accept the invite. On `/week`, check the partners and that nothing is double-booked.
5. On `/today`, the meter shows 62/67, tight, plus the nudge line.

Rehearse once with the network off. The fallbacks must carry every beat.

## Ahead or behind

- **Ahead:** polish only your own pages. Never take another branch's item.
- **Behind at G1 or minute 38:** cut from the bottom of your cut order. A late never-cut item gets your full focus.
- **Demo stays whole:** the base stubs keep it working: the canned diff, Simulate OA and the stub pages.
- **Contract change:** message the coordinator. Only the Integrator edits BASE files, on `integration`, and announces the change. Agents then run `git merge origin/integration`.
