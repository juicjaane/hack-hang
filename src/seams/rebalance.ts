// Owner: B. Rules engine (B3) with an Opus review pass (B4).
import { planWithClaude } from '@/modules/b/engine/planner';
import { rulesDraft } from '@/modules/b/engine/rules';
import { readStore, writeStore } from '@/lib/store';
import type { Event, Rebalance } from '@/lib/types';
import { getProfile } from './profile';

export async function triggerRebalance(t: { kind: 'new_task'|'what_if'; taskIds?: string[]; addEvents?: Event[] },
  o?: { dryRun?: boolean }): Promise<Rebalance> {
  if (t.kind === 'what_if') {
    const fixed = readStore().events.filter((e) => e.flexibility === 'fixed');
    const added = t.addEvents ?? [];
    const clashes = added.flatMap((a) => fixed
      .filter((f) => new Date(a.start) < new Date(f.end) && new Date(f.start) < new Date(a.end))
      .map((f) => `${a.title} conflicts with ${f.title}`));
    return {
      id: 'rb_preview', trigger: t.kind, status: 'preview', engine: 'rules',
      changes: added.map((a) => ({ id: `chg_add_${a.id}`, kind: 'add', domain: a.domain, targetId: a.id, title: a.title, after: { start: a.start, end: a.end, place: a.place }, reason: 'Preview only.' })),
      explanation: clashes.length ? clashes.join('; ') : 'Fits with no conflicts.',
    };
  }
  const s = readStore();
  const newTasks = s.tasks.filter((x) => t.taskIds?.includes(x.id));
  const draft = rulesDraft(newTasks, s.events, s.tasks, getProfile());
  // Opus reviews the draft only for real (persisted) runs; dry runs stay deterministic.
  const plan = o?.dryRun || !draft.changes.length ? { ...draft, live: false }
    : await planWithClaude({ draft: draft.changes, explanation: draft.explanation, newTasks, events: s.events, tasks: s.tasks, profile: getProfile() });
  const rebalance: Rebalance = {
    id: `rb_${readStore().rebalances.length + 1}`, trigger: t.kind, status: 'proposed', engine: plan.live ? 'claude' : 'rules',
    changes: plan.changes, explanation: plan.explanation,
  };
  if (!o?.dryRun) writeStore((s) => { s.rebalances.push(rebalance); });
  return rebalance;
}

export async function acceptRebalance(id: string, changeIds?: string[]): Promise<Rebalance> {
  const s = writeStore((s) => {
    const r = s.rebalances.find((x) => x.id === id);
    if (!r || r.status === 'accepted') return;
    for (const c of r.changes.filter((c) => !changeIds || changeIds.includes(c.id))) {
      if (c.kind === 'drop') s.events = s.events.filter((e) => e.id !== c.targetId);
      else if (c.kind === 'add' && c.after) {
        s.events.push({ id: `evt_${c.id}`, title: c.title, domain: c.domain, start: c.after.start, end: c.after.end, place: c.after.place, partners: c.after.partners, flexibility: 'movable', source: 'rebalancer', taskId: c.targetId ?? undefined });
      } else if (c.after) {
        const e = s.events.find((e) => e.id === c.targetId);
        if (e) Object.assign(e, c.after);
      }
    }
    r.status = 'accepted';
  });
  const r = s.rebalances.find((x) => x.id === id);
  if (!r) throw new Error(`Unknown rebalance ${id}`);
  return r;
}
