// Owner: B. Stub: replace the bodies, keep the signatures.
import { DEMO_REBALANCE } from '@/fixtures/maya';
import { readStore, writeStore } from '@/lib/store';
import type { Event, Rebalance } from '@/lib/types';

export async function triggerRebalance(t: { kind: 'new_task'|'what_if'; taskIds?: string[]; addEvents?: Event[] },
  o?: { dryRun?: boolean }): Promise<Rebalance> {
  if (t.kind === 'what_if') {
    const fixed = readStore().events.filter((e) => e.flexibility === 'fixed');
    const added = t.addEvents ?? [];
    const clashes = added.flatMap((a) => fixed
      .filter((f) => new Date(a.start) < new Date(f.end) && new Date(f.start) < new Date(a.end))
      .map((f) => `${a.title} conflicts with ${f.title}`));
    return {
      id: 'rb_preview', trigger: t.kind, status: 'preview', engine: 'stub',
      changes: added.map((a) => ({ id: `chg_add_${a.id}`, kind: 'add', domain: a.domain, targetId: a.id, title: a.title, after: { start: a.start, end: a.end, place: a.place }, reason: 'Preview only.' })),
      explanation: clashes.length ? clashes.join('; ') : 'Fits with no conflicts.',
    };
  }
  const rebalance: Rebalance = {
    id: `rb_${readStore().rebalances.length + 1}`, trigger: t.kind, status: 'proposed', engine: 'stub',
    changes: structuredClone(DEMO_REBALANCE),
    explanation: 'Your lab and a Jane Street OA both land Thursday, so the day was rebuilt.',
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
