// New, read-only module. Does not modify any existing seam, store, or page.
// Primary goal: surface CMU-specific research studies, surveys, and experiments that
// researchers and students post for other students to participate in (the kind of thing
// a university's SONA/Qualtrics-style research pool collects) — matched to a student's
// actual free time. Secondary: a small list of other flexible paid work.
// No background processes, no wallets, no mining: every listing is a page the student
// opens and signs up for themselves, if they choose to.
import { readStore } from '@/lib/store';
import { loadCheck } from '@/seams/load';
import studiesJson from '@/fixtures/studies.json';
import gigsJson from '@/fixtures/gigs.json';

export interface Study {
  id: string;
  title: string;
  researcher: string;
  compensation: string;
  estMinutes: number;
  mode: 'online' | 'in-person' | 'zoom';
  location?: string;
  eligibility: string[];
  availability: string;
  signupUrl: string;
  tags: string[];
}

export interface Gig {
  id: string;
  title: string;
  org: string;
  payRate: string;
  estMinutes: number;
  domain: string;
  tags: string[];
  url: string;
  note: string;
}

const STUDIES = studiesJson as Study[];
const GIGS = gigsJson as Gig[];

export interface Ranked<T> { item: T; fits: boolean }

/** Minutes of free time left today, using the same wake/sleep window as the rest of the app. */
function freeMinutesToday(): number {
  const { profile, events } = readStore();
  const [wh, wm] = profile.wake.split(':').map(Number);
  const [sh, sm] = profile.sleep.split(':').map(Number);
  const wake = wh * 60 + wm;
  let sleep = sh * 60 + sm;
  if (sleep <= wake) sleep += 24 * 60;
  const waking = sleep - wake;
  const busyToday = events.filter((e) => new Date(e.start).toDateString() === new Date().toDateString());
  const busyMinutes = busyToday.reduce((sum, e) => sum + (new Date(e.end).getTime() - new Date(e.start).getTime()) / 60000, 0);
  return Math.max(0, waking - busyMinutes);
}

/** Deterministic ranking: no Claude call needed, works identically with or without a key. */
export function rankOpportunities(): {
  studies: Ranked<Study>[];
  gigs: Ranked<Gig>[];
  freeMinutes: number;
  load: ReturnType<typeof loadCheck>;
} {
  const freeMinutes = freeMinutesToday();
  const load = loadCheck();
  const rank = <T extends { estMinutes: number }>(items: T[]): Ranked<T>[] =>
    [...items]
      .map((item) => ({ item, fits: item.estMinutes <= freeMinutes }))
      .sort((a, b) => Number(b.fits) - Number(a.fits) || a.item.estMinutes - b.item.estMinutes);
  return { studies: rank(STUDIES), gigs: rank(GIGS), freeMinutes, load };
}
