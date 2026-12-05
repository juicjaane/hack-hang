// B3: deterministic rules rebalancer and validator.
import { DEMO_REBALANCE } from '@/fixtures/maya';
import { now } from '@/lib/clock';
import type { Change, Event, Iso, Profile, Task } from '@/lib/types';
import { findPartners } from '@/seams/partners';

const MIN = 60_000;
const DAY = 1440 * MIN;
const OFFSET = 5 * 60 * MIN; // America/New_York in the demo week (-05:00)

/** Same format as fixtures' at(): YYYY-MM-DDTHH:MM:00-05:00. */
export function iso(ms: number): Iso {
  return new Date(ms - OFFSET).toISOString().slice(0, 16) + ':00-05:00';
}
export const ms = (s: Iso) => new Date(s).getTime();
/** Local midnight (ms) of the day containing t. */
const dayStart = (t: number) => t - ((t - OFFSET) % DAY + DAY) % DAY;
const weekday = (t: number) => new Date(t - OFFSET).getUTCDay(); // 0 = Sun
const hm = (s: string) => { const [h, m] = s.split(':').map(Number); return h * 60 + m; };
const overlaps = (a: Slot, b: Slot) => a.s < b.e && b.s < a.e;
const WEEKDAY = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

interface Slot { s: number; e: number }
const slotOf = (x: { start: Iso; end: Iso }): Slot => ({ s: ms(x.start), e: ms(x.end) });

/** Demo change ids always win; anything else is chg_<kind>_<target>. */
export function changeId(kind: Change['kind'], targetId: string): string {
  const demo = DEMO_REBALANCE.find((c) => c.kind === kind && c.targetId === targetId);
  return demo ? demo.id : `chg_${kind}_${targetId}`;
}

export function courseOf(title: string, task?: Task): string | undefined {
  return task?.courseCode ?? title.match(/\d{2}-\d{3}/)?.[0];
}

/** Validator: a change fails if its after-slot overlaps a fixed event or ends after its deadline. */
export function validate(changes: Change[], events: Event[], tasks: Task[]): Set<string> {
  const bad = new Set<string>();
  const fixed = events.filter((e) => e.flexibility === 'fixed');
  for (const c of changes) {
    if (c.kind === 'drop') {
      const e = events.find((x) => x.id === c.targetId);
      if (!e || e.flexibility === 'fixed') bad.add(c.id);
      continue;
    }
    if (!c.after) { bad.add(c.id); continue; }
    const a = slotOf(c.after);
    if (!(a.e > a.s) || Number.isNaN(a.s)) { bad.add(c.id); continue; }
    if (fixed.some((f) => f.id !== c.targetId && overlaps(a, slotOf(f)))) bad.add(c.id);
    const taskId = c.kind === 'add' ? c.targetId : events.find((e) => e.id === c.targetId)?.taskId;
    const task = tasks.find((t) => t.id === taskId);
    if (task && a.e > ms(task.dueAt)) bad.add(c.id);
  }
  return bad;
}

/** Onboarding may save times such as "9pm"; anything that is not HH:MM falls back to the demo defaults. */
function safeTimes(p: Profile): Profile {
  const t = (v: string | undefined, d: string) => (/^([01]?\d|2[0-3]):[0-5]\d$/.test(v ?? '') ? (v as string) : d);
  let start = t(p.deepWork?.start, '21:00'), end = t(p.deepWork?.end, '23:00');
  if (end <= start) [start, end] = ['21:00', '23:00'];
  return { ...p, wake: t(p.wake, '10:00'), sleep: t(p.sleep, '02:00'), deepWork: { place: p.deepWork?.place || 'Gates', start, end } };
}

/** Apply rules for new tasks. Returns ordered changes (adds, course, gym, cook, social, other). */
export function rulesDraft(newTasks: Task[], events: Event[], allTasks: Task[], rawProfile: Profile):
  { changes: Change[]; explanation: string } {
  const profile = safeTimes(rawProfile);
  const cur = new Map(events.map((e) => [e.id, slotOf(e)] as const));
  const fixed = events.filter((e) => e.flexibility === 'fixed').map(slotOf);
  const placed: { task: Task; slot: Slot; place?: string; displaced?: Event }[] = [];
  const wake = hm(profile.wake);
  let sleep = hm(profile.sleep);
  if (sleep <= wake) sleep += 1440;
  const earliest = Math.ceil(now().getTime() / (30 * MIN)) * 30 * MIN;

  const inDay = (sl: Slot) => {
    const d = dayStart(sl.s);
    // Allow the after-midnight tail of the previous day's waking window.
    return [d, d - DAY].some((d0) => sl.s >= d0 + wake * MIN && sl.e <= d0 + sleep * MIN);
  };
  const freeOfFixed = (sl: Slot) => !fixed.some((f) => overlaps(sl, f)) && !placed.some((p) => overlaps(sl, p.slot));
  const freeOfAll = (sl: Slot, except?: string) => freeOfFixed(sl) &&
    ![...cur].some(([id, s]) => id !== except && overlaps(sl, s));
  const ok = (sl: Slot, t: Task) => sl.s >= earliest && sl.e <= ms(t.dueAt) && inDay(sl);

  const firstFree = (t: Task): Slot | null => {
    const due = ms(t.dueAt);
    for (let d = dayStart(earliest); d <= due; d += DAY) {
      for (let m = wake; m + t.estMinutes <= sleep; m += 30) {
        const sl = { s: d + m * MIN, e: d + (m + t.estMinutes) * MIN };
        if (ok(sl, t) && freeOfAll(sl)) return sl;
      }
    }
    return null;
  };

  const sorted = [...newTasks].sort((a, b) => ms(a.dueAt) - ms(b.dueAt));
  const skipped: string[] = [];
  for (const t of sorted) {
    const len = t.estMinutes * MIN;
    const dueDay = dayStart(ms(t.dueAt));
    let slot: Slot | null = null, place: string | undefined, displaced: Event | undefined;
    // (1a) Displace a movable course work block on the due day: take its slot and place.
    // Only blocks outside the deep-work window, which is where rule (5) sends them.
    const deep = { s: dueDay + hm(profile.deepWork.start) * MIN, e: dueDay + hm(profile.deepWork.end) * MIN };
    const block = events.find((e) => e.flexibility === 'movable' && e.taskId && e.domain === 'academics' &&
      !placed.some((p) => p.displaced?.id === e.id) && dayStart(ms(e.start)) === dueDay &&
      !overlaps(slotOf(e), deep) && freeOfFixed(deep));
    if (block) {
      const sl = { s: ms(block.start), e: ms(block.start) + len };
      if (sl.e <= ms(block.end) && ok(sl, t) && freeOfFixed(sl)) { slot = sl; place = block.place; displaced = block; }
    }
    // (1b) Chain after an earlier task that is due the same day: start when that one is due.
    if (!slot) {
      const prev = [...placed].reverse().find((p) => dayStart(ms(p.task.dueAt)) === dueDay && ms(p.task.dueAt) < ms(t.dueAt));
      if (prev) {
        const sl = { s: ms(prev.task.dueAt), e: ms(prev.task.dueAt) + len };
        if (ok(sl, t) && freeOfFixed(sl)) { slot = sl; place = 'Home'; }
      }
    }
    // (1c) Otherwise the first free slot within wake and sleep, before due.
    if (!slot) slot = firstFree(t);
    if (!slot) { skipped.push(t.title); continue; }
    placed.push({ task: t, slot, place, displaced });
  }

  const adds: Change[] = placed.map((p) => ({
    id: changeId('add', p.task.id), kind: 'add', domain: p.task.domain, targetId: p.task.id, title: p.task.title,
    after: { start: iso(p.slot.s), end: iso(p.slot.e), ...(p.place ? { place: p.place } : {}) },
    reason: p.displaced
      ? `Takes the ${fmt(p.slot.s)} slot your ${p.displaced.title} block used, finishing before it is due.`
      : `Due ${fmtDay(ms(p.task.dueAt))} ${fmt(ms(p.task.dueAt))}, so it gets ${p.task.estMinutes} focused minutes first.`,
  }));

  // Clash days: a new block took a course block's slot or overlaps a movable event.
  const movables = events.filter((e) => e.flexibility === 'movable');
  const hits = (e: Event) => placed.some((p) => p.displaced?.id === e.id || overlaps(p.slot, slotOf(e)));
  const clashDays = new Set(placed.filter((p) => p.displaced || movables.some((e) => overlaps(p.slot, slotOf(e))))
    .map((p) => dayStart(p.slot.s)));
  const onClashDay = (e: Event) => clashDays.has(dayStart(ms(e.start)));
  const handled = new Set<string>(placed.flatMap((p) => p.displaced ? [p.displaced.id] : []));
  const moves: Change[] = [];
  const emit = (e: Event, kind: Change['kind'], sl: Slot, reason: string, extra: Partial<NonNullable<Change['after']>> = {}) => {
    cur.set(e.id, sl);
    moves.push({ id: changeId(kind, e.id), kind, domain: e.domain, targetId: e.id, title: e.title,
      before: { start: e.start, end: e.end }, after: { start: iso(sl.s), end: iso(sl.e), ...extra }, reason });
  };

  // (5) Displaced course block -> deep-work window the same day, with partners.
  for (const p of placed.filter((p) => p.displaced)) {
    const e = p.displaced!;
    const d = dayStart(ms(e.start));
    const sl = { s: d + hm(profile.deepWork.start) * MIN, e: d + hm(profile.deepWork.end) * MIN };
    const task = allTasks.find((t) => t.id === e.taskId);
    if (task && sl.e > ms(task.dueAt)) continue;
    if (!freeOfFixed(sl)) continue;
    const course = courseOf(e.title, task);
    const partners = course ? findPartners(course, { start: iso(sl.s), end: iso(sl.e) }).map((c) => c.name) : [];
    emit(e, 'move', sl, `Your ${fmt(sl.s)} ${profile.deepWork.place} deep-work block${partners.length ? `, with ${partners.length} people from your section` : ''}.`,
      { place: profile.deepWork.place, ...(partners.length ? { partners } : {}) });
  }
  // (2) Gym on a clash day -> next day, same time.
  for (const e of movables.filter((e) => e.domain === 'health' && /gym/i.test(e.title) && onClashDay(e) && !handled.has(e.id))) {
    const sl = { s: ms(e.start) + DAY, e: ms(e.end) + DAY };
    if (!freeOfAll(sl, e.id)) continue;
    handled.add(e.id);
    emit(e, 'move', sl, `${e.title.replace(/^Gym: /, '').replace(/^./, (c) => c.toUpperCase())} day moves to ${fmtDay(sl.s)} so ${fmtDay(ms(e.start))} can breathe.`);
  }
  // (3) Cooking that collides with a new block -> 25-min meal prep, 30 min before it.
  for (const e of movables.filter((e) => /cook/i.test(e.title) && onClashDay(e) && hits(e) && !handled.has(e.id))) {
    const next = placed.filter((p) => overlaps(p.slot, slotOf(e))).sort((a, b) => a.slot.s - b.slot.s)[0];
    const start = Math.floor((next.slot.s - 55 * MIN) / (30 * MIN)) * 30 * MIN;
    const sl = { s: start, e: start + 25 * MIN };
    if (!freeOfAll(sl, e.id)) continue;
    handled.add(e.id);
    const cuisine = profile.cuisines[0] ? profile.cuisines[0][0].toUpperCase() + profile.cuisines[0].slice(1) + ' ' : '';
    emit(e, 'replace', sl, `A quick ${cuisine}prep replaces an hour of cooking.`, { title: `25-min ${cuisine}meal prep` });
  }
  // (4) Social event overlapping a new block -> Saturday, same time.
  for (const e of movables.filter((e) => e.domain === 'social' && hits(e) && !handled.has(e.id))) {
    const add = ((6 - weekday(ms(e.start)) + 7) % 7) || 7;
    const sl = { s: ms(e.start) + add * DAY, e: ms(e.end) + add * DAY };
    if (!freeOfAll(sl, e.id)) continue;
    handled.add(e.id);
    emit(e, 'move', sl, `${e.title} moves to Saturday, not dropped.`);
  }
  // Anything else a new block landed on -> next day, same time.
  for (const e of movables.filter((e) => hits(e) && !handled.has(e.id))) {
    const sl = { s: ms(e.start) + DAY, e: ms(e.end) + DAY };
    if (!freeOfAll(sl, e.id)) continue;
    handled.add(e.id);
    emit(e, 'move', sl, `Moved a day later to make room.`);
  }

  let changes = [...adds, ...moves];
  const bad = validate(changes, events, allTasks);
  changes = changes.filter((c) => !bad.has(c.id));

  const days = [...new Set(placed.map((p) => p.slot.s).sort((a, b) => a - b).map(fmtDay))];
  const displacedTitles = placed.flatMap((p) => p.displaced ? [p.displaced.title.replace(/^\d{2}-\d{3} /, '')] : []);
  const newTitles = placed.map((p) => p.task.title.replace(/ prep$/i, ''));
  const uniq = [...new Set(newTitles)];
  let explanation = placed.length === 0 ? 'Nothing new needed a slot this week.'
    : clashDays.size
      ? `Your ${[...displacedTitles, ...uniq].map((x) => x.replace(/^15-213 /, '')).join(' and ')} both land ${days.join(' and ')}, so the day was rebuilt.`
      : `Placed ${placed.length} new task${placed.length > 1 ? 's' : ''} in free time on ${days.join(', ')}.`;
  if (displacedTitles.length + uniq.length > 2 && clashDays.size)
    explanation = `${placed.length} new tasks land ${days.join(', ')}; ${moves.length} existing block${moves.length === 1 ? '' : 's'} moved to make room.`;
  if (skipped.length) explanation += ` No slot before the deadline for: ${skipped.join(', ')}.`;
  return { changes, explanation };
}

function fmt(t: number): string {
  const d = new Date(t - OFFSET); const h = d.getUTCHours(), m = d.getUTCMinutes();
  return `${h % 12 || 12}${m ? ':' + String(m).padStart(2, '0') : ''}${h < 12 ? 'am' : 'pm'}`;
}
function fmtDay(t: number): string { return WEEKDAY[weekday(t)]; }
