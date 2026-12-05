// Owner: A.
import Link from 'next/link';
import { loadCheck } from '@/seams/load';
import { timeOf, todayItems } from '@/modules/a/today';

export const dynamic = 'force-dynamic';

const TONE = {
  ok: 'border-emerald-300 bg-emerald-50 text-emerald-900',
  tight: 'border-amber-300 bg-amber-50 text-amber-900',
  over: 'border-rose-300 bg-rose-50 text-rose-900',
} as const;
const BAR = { ok: 'bg-emerald-500', tight: 'bg-amber-500', over: 'bg-rose-500' } as const;

export default function Page() {
  const load = loadCheck();
  const { label, events, due, upcoming } = todayItems();
  const pct = Math.min(100, Math.round((load.required / load.available) * 100));
  const day = (iso: string) => new Date(iso).toLocaleDateString('en-US', { timeZone: 'America/New_York', weekday: 'short' });

  return (
    <section className="space-y-6">
      <header>
        <p className="text-sm text-gray-500">{label}</p>
        <h1 className="text-2xl font-semibold">Today</h1>
      </header>

      <div data-testid="load-meter" className={`rounded-lg border p-4 ${TONE[load.status]}`}>
        <div className="flex items-baseline justify-between">
          <span className="text-sm font-medium">Weekly load</span>
          <span className="text-lg font-semibold">{load.required} / {load.available} h · {load.status}</span>
        </div>
        <div className="mt-2 h-2 w-full rounded bg-white/70">
          <div className={`h-2 rounded ${BAR[load.status]}`} style={{ width: `${pct}%` }} />
        </div>
        <p className="mt-3 text-sm">This week is full but doable. Protecting your 9–11pm deep work and keeping sleep steady will help more than squeezing in extra hours.</p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <div>
          <h2 className="font-medium">Schedule</h2>
          {events.length === 0 ? <p className="mt-2 text-sm text-gray-500">Nothing scheduled today.</p> : (
            <ul className="mt-2 divide-y rounded border">
              {events.map((e) => (
                <li key={e.id} className="flex gap-3 px-3 py-2 text-sm">
                  <span className="w-32 shrink-0 tabular-nums text-gray-500">{timeOf(e.start)}–{timeOf(e.end)}</span>
                  <span>{e.title}{e.place ? <span className="text-gray-500"> · {e.place}</span> : null}</span>
                  <span className="ml-auto text-xs text-gray-400">{e.domain}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div>
          <h2 className="font-medium">Due today</h2>
          {due.length === 0 ? <p className="mt-2 text-sm text-gray-500">Nothing due today.</p> : (
            <ul className="mt-2 divide-y rounded border">
              {due.map((t) => <li key={t.id} className="px-3 py-2 text-sm">{t.title} <span className="text-gray-500">· {timeOf(t.dueAt)}</span></li>)}
            </ul>
          )}
          <h2 className="mt-4 font-medium">Coming up this week</h2>
          {upcoming.length === 0 ? <p className="mt-2 text-sm text-gray-500">Nothing else due this week.</p> : (
            <ul className="mt-2 divide-y rounded border">
              {upcoming.map((t) => (
                <li key={t.id} className="flex gap-3 px-3 py-2 text-sm">
                  <span className="w-28 shrink-0 text-gray-500">{day(t.dueAt)} {timeOf(t.dueAt)}</span>
                  <span>{t.title}</span>
                  <span className="ml-auto text-xs text-gray-400">{t.source}</span>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-3 text-sm"><Link href="/week" className="underline">Open the week</Link></p>
        </div>
      </div>
    </section>
  );
}
