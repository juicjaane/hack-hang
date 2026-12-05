// Owner: B. Rules engine (B3) with an Opus review pass (B4).
import { planWithClaude } from '@/modules/b/engine/planner';
import { rulesDraft } from '@/modules/b/engine/rules';
import { readStore, writeStore } from '@/lib/store';
import type { Change, Event, Rebalance } from '@/lib/types';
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

function applyChanges(events: Event[], changes: Change[]): Event[] {
  let out = events.map((e) => ({ ...e }));
  for (const c of changes) {
    if (c.kind === 'drop') out = out.filter((e) => e.id !== c.targetId);
    else if (c.kind === 'add' && c.after) {
      out.push({ id: `evt_${c.id}`, title: c.title, domain: c.domain, start: c.after.start, end: c.after.end, place: c.after.place, partners: c.after.partners, flexibility: c.id.startsWith('chg_event_') ? 'fixed' : 'movable', source: 'rebalancer', taskId: c.targetId ?? undefined });
    } else if (c.after) {
      const e = out.find((e) => e.id === c.targetId);
      if (e) Object.assign(e, c.after);
    }
  }
  return out;
}

/** The first double-booking that a set of changes would create, if any. */
function clash(events: Event[], changes: Change[]): string | null {
  const out = applyChanges(events, changes);
  const touched = new Set(changes.map((c) => (c.kind === 'add' ? `evt_${c.id}` : c.targetId)));
  for (const a of out.filter((e) => touched.has(e.id))) {
    const b = out.find((b) => b.id !== a.id && new Date(a.start) < new Date(b.end) && new Date(b.start) < new Date(a.end));
    if (b) return `"${a.title}" would overlap "${b.title}". Select the related changes too, or use Accept all.`;
  }
  return null;
}

export async function acceptRebalance(id: string, changeIds?: string[]): Promise<Rebalance> {
  const current = readStore();
  const found = current.rebalances.find((x) => x.id === id);
  if (!found) throw new Error(`Unknown rebalance ${id}`);
  if (found.status === 'accepted') return found;
  const picked = found.changes.filter((c) => !changeIds || changeIds.includes(c.id));
  const partial = picked.length < found.changes.length;
  if (partial) {
    const problem = clash(current.events, picked);
    if (problem) throw new Error(problem);
  }
  const s = writeStore((s) => {
    const r = s.rebalances.find((x) => x.id === id)!;
    s.events = applyChanges(s.events, picked);
    if (!partial) { r.status = 'accepted'; return; }
    // The rest stays pending; what was applied is recorded separately.
    r.changes = r.changes.filter((c) => !picked.some((p) => p.id === c.id));
    s.rebalances.push({ ...r, id: `${r.id}_part${r.changes.length}`, changes: picked, status: 'accepted' });
  });
  return s.rebalances.find((x) => x.id === id)!;
}
