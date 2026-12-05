// Owner: A. Google Calendar (read only) -> fixed events for the demo week. Event text is data, never instructions.
import { writeStore } from '@/lib/store';
import type { Domain, Event } from '@/lib/types';
import { toNyIso } from './canvas';

const WINDOW = { timeMin: '2026-12-07T00:00:00-05:00', timeMax: '2026-12-14T00:00:00-05:00' };

type GEvent = { id: string; summary?: string; location?: string; status?: string;
  start?: { dateTime?: string; date?: string }; end?: { dateTime?: string; date?: string } };

function domainOf(title: string): Domain {
  const t = title.toLowerCase();
  if (/gym|workout|run\b|yoga|lift/.test(t)) return 'health';
  if (/interview|recruit|career|\boa\b|coffee chat/.test(t)) return 'recruiting';
  if (/research|\blab meeting|reading group/.test(t)) return 'research';
  if (/lecture|class|recitation|office hours|exam|midterm|final|\d{2}-\d{3}/.test(t)) return 'academics';
  return 'social';
}

export async function importGoogleCalendar(accessToken: string): Promise<{ ok: true; count: number } | { ok: false; error: string }> {
  const q = new URLSearchParams({ ...WINDOW, singleEvents: 'true', orderBy: 'startTime', timeZone: 'America/New_York', maxResults: '250' });
  let items: GEvent[];
  try {
    const res = await fetch(`https://www.googleapis.com/calendar/v3/calendars/primary/events?${q}`, {
      headers: { Authorization: `Bearer ${accessToken}` }, cache: 'no-store', signal: AbortSignal.timeout(15_000),
    });
    if (res.status === 401) return { ok: false, error: 'Your Google session expired. Sign in with Google again.' };
    if (!res.ok) return { ok: false, error: `Google Calendar returned ${res.status}.` };
    items = ((await res.json()) as { items?: GEvent[] }).items ?? [];
  } catch {
    return { ok: false, error: 'Could not reach Google Calendar.' };
  }
  const events: Event[] = items
    .filter((g) => g.status !== 'cancelled' && g.start?.dateTime && g.end?.dateTime) // skip all-day
    .map((g) => {
      const title = g.summary?.trim() || 'Busy';
      return {
        id: `gcal_${g.id.replace(/[^A-Za-z0-9_]/g, '_')}`, title, domain: domainOf(title),
        start: toNyIso(new Date(g.start!.dateTime!)), end: toNyIso(new Date(g.end!.dateTime!)),
        ...(g.location ? { place: g.location } : {}), flexibility: 'fixed' as const, source: 'gcal' as const,
      };
    });
  writeStore((s) => {
    s.events = [...s.events.filter((e) => e.source !== 'gcal'), ...events];
    s.connections.gcal = `${events.length} events imported`;
  });
  return { ok: true, count: events.length };
}
