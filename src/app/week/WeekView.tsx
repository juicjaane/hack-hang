'use client';
import timeGridPlugin from '@fullcalendar/timegrid';
import FullCalendar from '@fullcalendar/react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import type { Change, Domain, Event, Iso, Rebalance } from '@/lib/types';

const COLORS: Record<Domain, string> = { academics: '#2563eb', recruiting: '#7c3aed', health: '#059669', social: '#db2777', research: '#d97706' };
// All data is -05:00, so showing the wall time as "UTC" renders New York time without a time zone plugin.
const wall = (iso: Iso) => iso.slice(0, 19);
const fmt = (iso: Iso) => {
  const d = new Date(`${wall(iso)}Z`);
  return d.toLocaleString('en-US', { weekday: 'short', hour: 'numeric', minute: '2-digit', timeZone: 'UTC' });
};
const withPartners = (title: string, partners?: string[]) => (partners?.length ? `${title} · with ${partners.join(', ')}` : title);

export function WeekView({ events, rebalance }: { events: Event[]; rebalance: Rebalance | null }) {
  const router = useRouter();
  const proposed = rebalance?.status === 'proposed' ? rebalance : null;
  const [picked, setPicked] = useState<string[]>(proposed?.changes.map((c) => c.id) ?? []);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');

  async function post(url: string, body: unknown, label: string) {
    setBusy(label); setError('');
    try {
      const res = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
      if (!res.ok) throw new Error((await res.json().catch(() => null))?.error ?? `Request failed (${res.status})`);
      return await res.json();
    } catch (err) {
      setError((err as Error).message);
      return null;
    } finally { setBusy(''); }
  }

  async function simulate() {
    const out = await post('/api/b/simulate', {}, 'Rebuilding your week…');
    if (!out) return;
    if (out.rebalanceId) router.push(`/week?rebalance=${out.rebalanceId}`);
    else setError('That invite was already added. Press "Reset demo" to replay it.');
  }

  async function accept(changeIds?: string[]) {
    if (await post('/api/b/accept', { id: proposed!.id, changeIds }, 'Applying…')) router.refresh();
  }

  const moving = new Set(proposed?.changes.filter((c) => picked.includes(c.id) && c.targetId && c.kind !== 'add').map((c) => c.targetId));
  const calendarEvents = [
    ...events.map((e) => ({
      id: e.id, title: withPartners(e.title, e.partners) + (e.place ? ` @ ${e.place}` : ''), start: wall(e.start), end: wall(e.end),
      backgroundColor: COLORS[e.domain], borderColor: COLORS[e.domain], classNames: moving.has(e.id) ? ['opacity-30', 'line-through'] : [],
    })),
    ...(proposed?.changes ?? []).filter((c) => c.after && picked.includes(c.id)).map((c) => ({
      id: `ghost_${c.id}`, title: `NEW: ${withPartners(c.after!.title ?? c.title, c.after!.partners)}`, start: wall(c.after!.start), end: wall(c.after!.end),
      backgroundColor: '#fef3c7', borderColor: COLORS[c.domain], textColor: '#111827', classNames: ['border-2', 'border-dashed'],
    })),
  ];

  const groups = proposed || rebalance
    ? Object.entries(Object.groupBy((rebalance as Rebalance).changes, (c) => c.domain)) as [Domain, Change[]][]
    : [];

  return (
    <section>
      <div className="flex items-center gap-3">
        <button onClick={simulate} disabled={!!busy} className="ml-btn ml-btn-ghost ml-auto text-sm">Simulate OA</button>
      </div>
      {busy && <p className="mt-2 animate-pulse text-sm ml-muted">{busy}</p>}
      {error && <p className="mt-2 text-sm text-(--danger)">{error}</p>}
      <div className="mt-4 flex flex-col gap-4 lg:flex-row">
        <div className="ml-card ml-calendar min-w-0 flex-1 !p-2 text-xs">
          <FullCalendar plugins={[timeGridPlugin]} initialView="timeGridWeek" initialDate="2026-12-07" firstDay={1} timeZone="UTC"
            now="2026-12-08T09:00:00" headerToolbar={false} allDaySlot={false} slotMinTime="09:00:00" slotMaxTime="26:00:00"
            height="auto" slotEventOverlap={false} dayHeaderFormat={{ weekday: 'short', month: 'numeric', day: 'numeric' }} events={calendarEvents} />
        </div>
        {rebalance && (
          <aside className="ml-card w-full shrink-0 text-sm lg:w-96">
            <h2 className="text-lg font-semibold">{proposed ? 'Proposed changes' : 'Changes applied'}</h2>
            <p className="mt-1 ml-muted">{rebalance.explanation}</p>
            {proposed && (
              <div className="mt-3 flex flex-wrap gap-2">
                <button onClick={() => accept()} disabled={!!busy} className="ml-btn ml-btn-primary">Accept all</button>
                <button onClick={() => accept(picked)} disabled={!!busy || !picked.length} className="ml-btn ml-btn-ghost">Accept selected ({picked.length})</button>
              </div>
            )}
            {groups.map(([domain, changes]) => (
              <div key={domain} className="mt-4">
                <h3 className="ml-eyebrow flex items-center gap-1.5">
                  <span aria-hidden="true" className="size-2 shrink-0 rounded-full" style={{ background: COLORS[domain] }} />
                  {domain}
                </h3>
                {changes.map((c) => (
                  <label key={c.id} className="mt-2 flex gap-2">
                    {proposed && <input type="checkbox" checked={picked.includes(c.id)} onChange={() => setPicked((p) => p.includes(c.id) ? p.filter((x) => x !== c.id) : [...p, c.id])} style={{ accentColor: 'var(--accent)' }} />}
                    <span>
                      <b>{c.after?.title ?? c.title}</b>
                      <span className="ml-mono block text-xs ml-muted">{c.before ? `${fmt(c.before.start)} → ` : 'New: '}{c.after ? fmt(c.after.start) : 'dropped'}{c.after?.place ? ` · ${c.after.place}` : ''}{c.after?.partners?.length ? ` · with ${c.after.partners.join(', ')}` : ''}</span>
                      <span className="block ml-muted">{c.reason}</span>
                    </span>
                  </label>
                ))}
              </div>
            ))}
            <p className="mt-4 text-xs ml-muted">Nothing changes until you accept. Planned by: {rebalance.engine}.</p>
          </aside>
        )}
      </div>
    </section>
  );
}
