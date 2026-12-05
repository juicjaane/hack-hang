// Owner: A. Today's items, by the demo clock, in America/New_York.
import { now } from '@/lib/clock';
import { readStore } from '@/lib/store';
import type { Event, Task } from '@/lib/types';

const TZ = 'America/New_York';
const dayKey = (d: Date) => d.toLocaleDateString('en-CA', { timeZone: TZ });
export const timeOf = (iso: string) =>
  new Date(iso).toLocaleTimeString('en-US', { timeZone: TZ, hour: 'numeric', minute: '2-digit' });

export function todayItems(): { label: string; events: Event[]; due: Task[]; upcoming: Task[] } {
  const s = readStore();
  const n = now();
  const today = dayKey(n);
  const events = s.events.filter((e) => dayKey(new Date(e.start)) === today)
    .sort((a, b) => a.start.localeCompare(b.start));
  const due = s.tasks.filter((t) => dayKey(new Date(t.dueAt)) === today);
  const week = n.getTime() + 7 * 86_400_000;
  const upcoming = s.tasks
    .filter((t) => { const at = new Date(t.dueAt).getTime(); return at > n.getTime() && at <= week && !due.includes(t); })
    .sort((a, b) => a.dueAt.localeCompare(b.dueAt));
  const label = n.toLocaleDateString('en-US', { timeZone: TZ, weekday: 'long', month: 'long', day: 'numeric' });
  return { label, events, due, upcoming };
}
