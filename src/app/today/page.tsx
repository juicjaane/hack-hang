// Owner: A.
import Link from 'next/link';
import { loadCheck } from '@/seams/load';
import { timeOf, todayItems } from '@/modules/a/today';

export const dynamic = 'force-dynamic';

const STATUS_LABEL = { ok: 'On track', tight: 'Tight', over: 'Over capacity' } as const;

export default function Page() {
  const load = loadCheck();
  const { label, events, due, upcoming } = todayItems();
  const pct = Math.min(100, Math.round((load.required / load.available) * 100));
  const day = (iso: string) => new Date(iso).toLocaleDateString('en-US', { timeZone: 'America/New_York', weekday: 'short' });
  const danger = load.status === 'over';

  return (
    <section className="space-y-8">
      <header>
        <p className="ml-eyebrow">{label}</p>
        <h1 className="mt-1 text-3xl font-semibold">Today</h1>
      </header>

      <div data-testid="load-meter" className="ml-card">
        <div className="flex items-baseline justify-between gap-3">
          <span className="ml-eyebrow">Weekly load</span>
          <span className={`ml-mono text-lg font-semibold ${danger ? 'text-(--danger)' : ''}`}>{load.required}/{load.available}h</span>
        </div>
        <div className="ml-bar mt-3">
          <div className={`ml-bar-fill ${danger ? 'ml-bar-fill-danger' : ''}`} style={{ width: `${pct}%` }} />
        </div>
        <p className="mt-3">
          <span className={danger ? 'ml-chip ml-chip-danger' : load.status === 'ok' ? 'ml-chip ml-chip-accent' : 'ml-chip'}>{STATUS_LABEL[load.status]}</span>
        </p>
        <p className="mt-3 text-sm ml-muted">This week is full but doable. Protecting 9–11pm deep work and steady sleep beats squeezing in extra hours.</p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <div className="ml-card">
          <h2 className="font-medium">Schedule</h2>
          {events.length === 0 ? <p className="mt-2 text-sm ml-muted">Nothing scheduled today.</p> : (
            <ul className="mt-3 divide-y divide-(--border)">
              {events.map((e) => (
                <li key={e.id} className="flex gap-3 py-2.5 text-sm">
                  <span className="ml-mono w-32 shrink-0 ml-muted">{timeOf(e.start)}–{timeOf(e.end)}</span>
                  <span>{e.title}{e.place ? <span className="ml-muted"> · {e.place}</span> : null}</span>
                  <span className="ml-auto ml-chip">{e.domain}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="ml-card">
          <h2 className="font-medium">Due today</h2>
          {due.length === 0 ? <p className="mt-2 text-sm ml-muted">Nothing due today.</p> : (
            <ul className="mt-3 divide-y divide-(--border)">
              {due.map((t) => <li key={t.id} className="py-2.5 text-sm">{t.title} <span className="ml-muted">· {timeOf(t.dueAt)}</span></li>)}
            </ul>
          )}
          <h2 className="mt-5 font-medium">Coming up this week</h2>
          {upcoming.length === 0 ? <p className="mt-2 text-sm ml-muted">Nothing else due this week.</p> : (
            <ul className="mt-3 divide-y divide-(--border)">
              {upcoming.map((t) => (
                <li key={t.id} className="flex gap-3 py-2.5 text-sm">
                  <span className="ml-mono w-28 shrink-0 ml-muted">{day(t.dueAt)} {timeOf(t.dueAt)}</span>
                  <span>{t.title}</span>
                  <span className="ml-auto ml-chip">{t.source}</span>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-4 text-sm"><Link href="/week" className="ml-link">Open the week</Link></p>
        </div>
      </div>
    </section>
  );
}
