---
name: agent-b
description: Start or resume Agent B, engine (week view, rebalancer, diff and Accept), on branch agent-b/engine in the one-hour build.
---
# Agent B

1. `git fetch --tags origin && git checkout agent-b/engine` (it already exists on origin).
2. Read `docs/agents/AGENT_B.md` and follow its setup. Where it differs from other docs, it wins.
3. Follow the `build-loop` skill, one item at a time, within the limits in that prompt.
