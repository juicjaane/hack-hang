// Owner: A. Canvas ICS feed -> academics tasks. The feed URL is private: never log or store it.
import ical, { type VEvent } from 'node-ical';
import { now } from '@/lib/clock';
import { writeStore } from '@/lib/store';
import type { Task } from '@/lib/types';
import { upsertFromSource } from '@/seams/ingest';

const pad = (n: number) => String(n).padStart(2, '0');

/** ISO in America/New_York with the demo-week offset (-05:00). */
export function toNyIso(d: Date, dateOnly = false): string {
  if (dateOnly) return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T23:59:00-05:00`;
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
  }).formatToParts(d).map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:${p.second}-05:00`;
}

const text = (v: unknown) => (typeof v === 'string' ? v : (v as { val?: string } | undefined)?.val ?? '');

export function parseCanvasIcs(body: string): Omit<Task, 'id'>[] {
  const all = Object.values(ical.sync.parseICS(body)).filter((c): c is VEvent => c?.type === 'VEVENT').filter((e) => !!e.start);
  const assignments = all.filter((e) => /assignment/i.test(e.uid ?? ''));
  const picked = assignments.length ? assignments : all;
  const from = now().getTime();
  const to = from + 14 * 86_400_000;
  return picked.flatMap((e) => {
    const start = e.start as Date & { dateOnly?: boolean };
    const dueAt = toNyIso(start, !!start.dateOnly);
    const at = new Date(dueAt).getTime();
    if (at < from || at > to) return [];
    const title = text(e.summary).trim() || 'Canvas assignment';
    const course = title.match(/\[([^\]]+)\]\s*$/)?.[1];
    const uid = (e.uid ?? title).toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
    return [{
      title, domain: 'academics' as const, dueAt, estMinutes: 120, priority: 3 as const,
      source: 'canvas' as const, externalId: `canvas_${uid}`, ...(course ? { courseCode: course } : {}),
    }];
  });
}

export async function importCanvas(url: string): Promise<{ ok: true; count: number; rebalanceId: string | null } | { ok: false; error: string }> {
  let body: string;
  try {
    const u = new URL(url.trim().replace(/^webcal:/i, 'https:'));
    if (u.protocol !== 'https:') return { ok: false, error: 'Use an https calendar feed URL.' };
    const res = await fetch(u, { cache: 'no-store', signal: AbortSignal.timeout(15_000) });
    if (!res.ok) return { ok: false, error: `Feed returned ${res.status}.` };
    body = await res.text();
  } catch {
    return { ok: false, error: 'Could not fetch that feed. Check the URL and your network.' };
  }
  let items: Omit<Task, 'id'>[];
  try { items = parseCanvasIcs(body); } catch { return { ok: false, error: 'That does not look like an ICS calendar feed.' }; }
  const { rebalanceId } = items.length ? await upsertFromSource(items) : { rebalanceId: null };
  writeStore((s) => { s.connections.canvas = `${items.length} assignments imported`; });
  return { ok: true, count: items.length, rebalanceId };
}
