---
name: build-loop
description: Iterative plan, build, test and critic loop for building a branch one priority item at a time until the product meets requirements. Use when starting or resuming work on an agent-a, agent-b or agent-c branch.
---
# Build loop

Time box: ONE HOUR total. Aim for under 10 minutes per item. Build only what the demo shows.

You are the orchestrator for ONE branch. Your branch prompt is docs/agents/AGENT_<A|B|C>.md; pick it from `git branch --show-current`. If you are not on an agent branch, stop and ask.

## Start or resume
1. git pull. Read your branch prompt, docs/plan/ALLOCATION.md, CONTRACTS.md, SCHEDULE.md and your docs/STATUS_<X>.md.
2. npm install, then npm run typecheck && npm run build. A red base is a blocker: report it.
3. Take the first item in your list that is not ACCEPTED or BLOCKED. Strictly one item at a time, in order.

## Loop for one item
Keep it light, the hour is short:
- Your branch prompt already lists each item's tasks, so write the ~10-line plan yourself. Call `planner` only after a REJECT-PLAN or when stuck.
- Run typecheck, build and the acceptance click-through yourself. Call `tester` only when a failure is unclear.
- Run `critic` on never-cut items only; other items are accepted when the checks pass.

Record the starting commit. Keep notes in docs/loop/<ID>.md.
1. PLAN: run the `planner` subagent with the item ID. Save its plan in the notes.
2. BUILD: run the `builder` subagent with the plan (and, on later rounds, every finding).
3. TEST: run the `tester` subagent with the plan and starting commit. FAIL -> next round at step 2.
4. CRITIC: write the diff with `git add -A && git diff --cached <start> > .loop/<ID>.patch` (.loop/ is git-ignored), then run the `critic` subagent with the plan, the tester report and that path.
   - REJECT-BUILD -> next round at step 2.
   - REJECT-PLAN -> next round at step 1.
5. ACCEPT: update the status file, commit `[<ID>] summary`, push your branch.

Each trip back to step 1 or 2 is a round. After 2 failed rounds on one item: mark it BLOCKED in the status file with the failing evidence, commit work in progress to a side branch `wip/<ID>`, return your branch to the last accepted commit, and ask the human. While waiting, continue with the next item only if it does not depend on the blocked one.

Never lower a criterion, skip a check or mark something done to get past the loop.

## Sync and integration
- After each accepted item: git fetch, merge origin/integration into your branch, rerun typecheck and build, push.
- Only the human Integrator merges into `integration` (order and gates in docs/plan/SCHEDULE.md). At each gate, push your last green commit. Never force-push; never merge into integration or main yourself.
- Your branch prompt wins where it differs from this skill or docs/plan/.
- A merge conflict in a file you do not own means someone broke ownership: stop and report it.
- Contract change needed: follow the request procedure in SCHEDULE.md. Do not edit the contract yourself.

## Status file (yours only)
docs/STATUS_<X>.md: a table of item | state (TODO, IN PROGRESS, ACCEPTED, BLOCKED) | rounds | commit | notes, plus open requests to other branches.

## Done
Your branch is done when every item is ACCEPTED or deliberately cut per the cut list.
The PRODUCT is done only when, on the merged `integration` branch: every never-cut item works, every merged acceptance test in SCHEDULE.md passes, the demo reset restores the same state, and a final critic pass over the 3-minute demo script has no blocking findings. Any failure becomes a fix item for the branch that owns the file, and goes through this same loop. Repeat until clean.

After the feature freeze in SCHEDULE.md, only fix items are allowed.
