// New, read-only module. Does not modify any existing seam, store, or page.
// Surfaces real, student-opt-in paid micro-work (annotation, paid studies, tutoring) that
// fits a student's free time today. No background processes, no wallets, no mining: every
// link here is a page the student opens and applies to themselves, if they choose to.
import { readStore } from '@/lib/store';
import { loadCheck } from '@/seams/load';
import gigsJson from '@/fixtures/gigs.json';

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

const GIGS = gigsJson as Gig[];

export interface RankedGig extends Gig {
  fits: boolean; // true if estMinutes <= the student's free time today, as a simple no-key heuristic
}

/** Minutes of free time left today, using the same wake/sleep window as the rest of the app. */
function freeMinutesToday(): number {
  const { profile, events } = readStore();
  const [wh, wm] = profile.wake.split(':').map(Number);
  const [sh, sm] = profile.sleep.split(':').map(Number);
  const wake = wh * 60 + wm;
  let sleep = sh * 60 + sm;
  if (sleep <= wake) sleep += 24 * 60;
  const waking = sleep - wake;
  const busyToday = events.filter((e) => {
    const d = new Date(e.start);
    const today = new Date();
    return d.toDateString() === today.toDateString();
  });
  const busyMinutes = busyToday.reduce((sum, e) => sum + (new Date(e.end).getTime() - new Date(e.start).getTime()) / 60000, 0);
  return Math.max(0, waking - busyMinutes);
}

/** Simple, deterministic ranking: no Claude call needed, works identically with or without a key. */
export function rankGigs(): { gigs: RankedGig[]; freeMinutes: number; load: ReturnType<typeof loadCheck> } {
  const freeMinutes = freeMinutesToday();
  const load = loadCheck();
  const gigs = [...GIGS]
    .map((g) => ({ ...g, fits: g.estMinutes <= freeMinutes }))
    .sort((a, b) => Number(b.fits) - Number(a.fits) || a.estMinutes - b.estMinutes);
  return { gigs, freeMinutes, load };
}
