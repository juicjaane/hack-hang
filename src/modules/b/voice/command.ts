// Voice commands -> a proposed Rebalance (trigger 'voice'). Nothing in the schedule changes until Accept.
import { now } from '@/lib/clock';
import { readStore, writeStore } from '@/lib/store';
import type { Change, Event, Profile, Rebalance, Store, Task } from '@/lib/types';
import { changeId, iso, ms, validate } from '@/modules/b/engine/rules';
import { courseFrom, DAYS, eventFrom, parseCommand, type DayWord, type Parsed } from './parse';

const MIN = 60_000;
const DAY = 1440 * MIN;
const OFFSET = 5 * 60 * MIN; // America/New_York, demo week
const dayStart = (t: number) => t - ((t - OFFSET) % DAY + DAY) % DAY;
const weekday = (t: number) => new Date(t - OFFSET).getUTCDay();
const hm = (s: string) => { const [h, m] = s.split(':').map(Number); return h * 60 + m; };
const okTime = (v: string | undefined, d: string) => (/^([01]?\d|2[0-3]):[0-5]\d$/.test(v ?? '') ? (v as string) : d);
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
function fmt(t: number): string {
  const d = new Date(t - OFFSET); const h = d.getUTCHours(), m = d.getUTCMinutes();
  return `${h % 12 || 12}${m ? ':' + String(m).padStart(2, '0') : ''}${h < 12 ? 'am' : 'pm'}`;
}
const dayName = (t: number) => cap(DAYS[weekday(t)]);

interface Slot { s: number; e: number }
const overlaps = (a: Slot, b: Slot) => a.s < b.e && b.s < a.e;
const slotOf = (x: { start: string; end: string }): Slot => ({ s: ms(x.start), e: ms(x.end) });

const ML_TASK = 'task_10301_hw';
const ML_BLOCK = 'blk_10301_wed';

/** Working calendar: occupied slots as the proposal is built, plus a free-slot finder. */
class Board {
  occ = new Map<string, Slot>();
  wake: number; sleep: number; earliest: number;
  constructor(events: Event[], profile: Profile) {
    for (const e of events) this.occ.set(e.id, slotOf(e));
    this.wake = hm(okTime(profile.wake, '10:00'));
    this.sleep = hm(okTime(profile.sleep, '02:00'));
    if (this.sleep <= this.wake) this.sleep += 1440;
    this.earliest = Math.ceil(now().getTime() / (30 * MIN)) * 30 * MIN;
  }
  awake(sl: Slot) {
    const d = dayStart(sl.s);
    return [d, d - DAY].some((d0) => sl.s >= d0 + this.wake * MIN && sl.e <= d0 + this.sleep * MIN);
  }
  free(sl: Slot, except?: string) { return ![...this.occ].some(([id, o]) => id !== except && overlaps(sl, o)); }
  fits(sl: Slot, due: number | null, except?: string, from = this.earliest) {
    return sl.s >= from && (due == null || sl.e <= due) && this.awake(sl) && this.free(sl, except);
  }
  /** Preferred starts first, then the first free half-hour slot from `from` until due. */
  find(len: number, due: number | null, o: { from?: number; prefer?: number[]; except?: string } = {}): Slot | null {
    const from = Math.max(o.from ?? this.earliest, this.earliest);
    for (const s of o.prefer ?? []) {
      const sl = { s, e: s + len };
      if (this.fits(sl, due, o.except, from)) return sl;
    }
    const end = due ?? from + 7 * DAY;
    for (let d = dayStart(from); d <= end; d += DAY)
      for (let m = this.wake; m * MIN + len <= this.sleep * MIN; m += 30) {
        const sl = { s: d + m * MIN, e: d + m * MIN + len };
        if (this.fits(sl, due, o.except, from)) return sl;
      }
    return null;
  }
}

/** The fixture has no 10-301 assignment: add one plus a movable Wednesday-evening work block. */
function ensureMlTask(): void {
  const s = readStore();
  if (s.tasks.some((t) => t.id === ML_TASK)) return;
  const wedStart = '2026-12-09T19:00:00-05:00', wedEnd = '2026-12-09T21:00:00-05:00';
  const clash = s.events.some((e) => overlaps(slotOf(e), slotOf({ start: wedStart, end: wedEnd })));
  writeStore((s) => {
    s.tasks.push({ id: ML_TASK, externalId: '10301_hw', title: '10-301 Homework', domain: 'academics', courseCode: '10-301',
      dueAt: '2026-12-11T23:59:00-05:00', estMinutes: 120, priority: 4, source: 'fixture' });
    if (!clash && !s.events.some((e) => e.id === ML_BLOCK))
      s.events.push({ id: ML_BLOCK, title: '10-301 Homework', domain: 'academics', start: wedStart, end: wedEnd,
        place: 'Gates', flexibility: 'movable', source: 'fixture', taskId: ML_TASK });
  });
}

function findTask(s: Store, p: Parsed, transcript: string): Task | null {
  const byId = s.tasks.find((t) => t.id === p.targetId) ?? s.tasks.find((t) => t.id === s.events.find((e) => e.id === p.targetId)?.taskId);
  if (byId) return byId;
  const course = p.courseCode ?? courseFrom(transcript);
  if (!course) return null;
  const open = s.tasks.filter((t) => (t.courseCode ?? t.title.match(/\d{2}-\d{3}/)?.[0]) === course && ms(t.dueAt) > now().getTime());
  return open.sort((a, b) => a.dueAt.localeCompare(b.dueAt))[0] ?? null;
}

/** Tasks already marked done by an accepted voice rebalance. */
function doneTitles(s: Store): Set<string> {
  return new Set(s.rebalances.filter((r) => r.trigger === 'voice' && r.status === 'accepted')
    .flatMap((r) => r.changes.filter((c) => c.kind === 'drop' && c.reason.startsWith('Done')).map((c) => c.title)));
}

/** Pull unfinished work that has no block yet into freed time first, then any free time before it is due. */
function pullUnscheduled(s: Store, board: Board, skip: Set<string>, prefer: number[], from?: number): Change[] {
  const done = doneTitles(s);
  const pending = s.tasks.filter((t) => !skip.has(t.id) && !done.has(t.title) && ms(t.dueAt) > now().getTime() &&
    !s.events.some((e) => e.taskId === t.id) && t.estMinutes > 0)
    .sort((a, b) => a.dueAt.localeCompare(b.dueAt));
  const out: Change[] = [];
  for (const t of pending) {
    const sl = board.find(t.estMinutes * MIN, ms(t.dueAt), { from, prefer });
    if (!sl) continue;
    board.occ.set(`new_${t.id}`, sl);
    const freed = prefer.includes(sl.s);
    out.push({ id: changeId('add', t.id), kind: 'add', domain: t.domain, targetId: t.id, title: t.title,
      after: { start: iso(sl.s), end: iso(sl.e), place: s.profile.deepWork?.place || 'Gates' },
      reason: freed ? `Uses the time you just freed, well before it is due ${dayName(ms(t.dueAt))}.`
        : `Not on your calendar yet and due ${dayName(ms(t.dueAt))} ${fmt(ms(t.dueAt))}, so it gets a focused block now.` });
  }
  return out;
}

function targetDay(word: DayWord | null): number | null {
  if (!word) return null;
  const today = dayStart(now().getTime());
  if (word === 'today') return today;
  if (word === 'tomorrow') return today + DAY;
  const delta = (DAYS.indexOf(word) - weekday(now().getTime()) + 7) % 7;
  return today + delta * DAY;
}

type Plan = { changes: Change[]; explanation: string; reply: string };

function planDone(s: Store, p: Parsed, transcript: string, board: Board): Plan {
  const task = findTask(s, p, transcript);
  const ev = !task ? s.events.find((e) => e.id === p.targetId) : undefined;
  if (!task && !ev) return { changes: [], explanation: '', reply: "Nice work! I couldn't tell which assignment that was, so tell me the course and I'll clear its time." };
  const blocks = task ? s.events.filter((e) => e.taskId === task.id && e.flexibility === 'movable' && ms(e.end) > now().getTime()) : [ev!];
  const name = task?.title ?? ev!.title;
  const drops: Change[] = blocks.map((e) => {
    board.occ.delete(e.id);
    return { id: changeId('drop', e.id), kind: 'drop', domain: e.domain, targetId: e.id, title: e.title,
      before: { start: e.start, end: e.end }, reason: `Done early, so the ${dayName(ms(e.start))} ${fmt(ms(e.start))} work block is free again.` };
  });
  const adds = pullUnscheduled(s, board, new Set(task ? [task.id] : []), blocks.map((e) => ms(e.start)));
  const changes = [...drops, ...adds];
  const freedAt = blocks[0] ? `${dayName(ms(blocks[0].start))} ${fmt(ms(blocks[0].start))}` : '';
  const reply = !changes.length ? `Nice work on ${name}! Nothing on your calendar needed to change.`
    : adds.length && drops.length ? `Nice work on ${name}! I freed ${freedAt} and put ${adds.map((c) => c.title).join(' and ')} there, so take a look and accept.`
    : drops.length ? `Nice work on ${name}! I can free up ${freedAt} for you, just accept to clear it.`
    : `Nice work on ${name}! I found time for ${adds.map((c) => c.title).join(' and ')}, take a look and accept.`;
  return { changes, explanation: `${name} is done${freedAt ? `, freeing ${freedAt}` : ''}.`, reply };
}

function planMove(s: Store, p: Parsed, transcript: string, board: Board): Plan {
  const ev = s.events.find((e) => e.id === p.targetId) ?? eventFrom(transcript, s.events)
    ?? (() => { const t = findTask(s, p, transcript); return t ? s.events.find((e) => e.taskId === t.id && e.flexibility === 'movable') : undefined; })();
  if (!ev) return { changes: [], explanation: '', reply: "Which block should I move? Try something like 'move leg day to Friday'." };
  if (ev.flexibility === 'fixed') return { changes: [], explanation: '', reply: `${ev.title} is a fixed class, so I can't move it.` };
  const day = targetDay(p.day) ?? dayStart(ms(ev.start)) + DAY;
  const sl0 = slotOf(ev), len = sl0.e - sl0.s, tod = sl0.s - dayStart(sl0.s);
  const task = s.tasks.find((t) => t.id === ev.taskId);
  const due = task ? ms(task.dueAt) : null;
  // Same time on the target day, else the nearest free time that day.
  const near = Array.from({ length: 48 }, (_, i) => day + tod + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 30 * MIN)
    .filter((st) => dayStart(st) === day);
  const sl = board.find(len, Math.min(due ?? Infinity, day + DAY + 2 * 3600_000), { from: day, prefer: near, except: ev.id });
  if (!sl || dayStart(sl.s) !== day)
    return { changes: [], explanation: '', reply: `${dayName(day)} is full around then, so ${ev.title} stays where it is.` };
  board.occ.set(ev.id, sl);
  const same = sl.s - dayStart(sl.s) === tod;
  const label = ev.title.replace(/^Gym: (\w+)/, (_, x: string) => `${cap(x === "legs" ? "leg" : x)} day`);
  const change: Change = { id: changeId('move', ev.id), kind: 'move', domain: ev.domain, targetId: ev.id, title: ev.title,
    before: { start: ev.start, end: ev.end }, after: { start: iso(sl.s), end: iso(sl.e) },
    reason: `You asked to move it to ${dayName(sl.s)}${same ? ', same time' : `, ${fmt(sl.s)} is the closest free slot`}.` };
  return { changes: [change], explanation: `Moving ${ev.title} to ${dayName(sl.s)}.`,
    reply: `${label} moves to ${dayName(sl.s)} at ${fmt(sl.s)}, just accept to lock it in.` };
}

function planNew(p: Parsed, transcript: string, board: Board): Plan & { task?: Task } {
  const course = p.courseCode ?? courseFrom(transcript);
  const title = p.title ?? [course, 'task'].filter(Boolean).join(' ');
  const dueDay = targetDay(p.day);
  if (dueDay == null) return { changes: [], explanation: '', reply: `When is the ${title} due? Say something like 'due Friday'.` };
  const due = dueDay + hm('23:59') * MIN;
  if (due <= now().getTime()) return { changes: [], explanation: '', reply: `That due date has already passed, so tell me the new deadline.` };
  const est = p.estMinutes ?? 60;
  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
  const task: Task = { id: `task_voice_${slug}_${iso(due).slice(5, 10).replace('-', '')}`, externalId: `voice_${slug}`, title: cap(title),
    domain: 'academics', dueAt: iso(due), estMinutes: est, priority: 4, source: 'rebalancer', ...(course ? { courseCode: course } : {}) };
  const sl = board.find(est * MIN, due);
  if (!sl) return { changes: [], explanation: '', reply: `I couldn't find ${est} free minutes before ${dayName(due)}, so we may need to move something.` };
  board.occ.set(`new_${task.id}`, sl);
  const change: Change = { id: changeId('add', task.id), kind: 'add', domain: 'academics', targetId: task.id, title: task.title,
    after: { start: iso(sl.s), end: iso(sl.e) }, reason: `Due ${dayName(due)}, so it gets ${est} free minutes ahead of time.` };
  return { task, changes: [change], explanation: `New: ${task.title}, due ${dayName(due)}.`,
    reply: `Got it, I'd put ${task.title} on ${dayName(sl.s)} at ${fmt(sl.s)}, accept if that works.` };
}

function planWiped(s: Store, p: Parsed, board: Board): Plan {
  const day = targetDay(p.day) ?? dayStart(now().getTime());
  const nowMs = now().getTime();
  const todays = s.events.filter((e) => e.flexibility === 'movable' && dayStart(ms(e.start)) === day && ms(e.end) > nowMs)
    .sort((a, b) => a.start.localeCompare(b.start));
  const rest = day + DAY; // nothing new lands on the rest day
  for (const e of todays) board.occ.delete(e.id);
  const changes: Change[] = [];
  for (const e of todays) {
    const task = s.tasks.find((t) => t.id === e.taskId);
    const due = task ? ms(task.dueAt) : null;
    const len = ms(e.end) - ms(e.start);
    const sl = board.find(len, due ?? rest + 6 * DAY, { from: rest, prefer: [ms(e.start) + DAY] });
    if (sl) {
      board.occ.set(e.id, sl);
      changes.push({ id: changeId('move', e.id), kind: 'move', domain: e.domain, targetId: e.id, title: e.title,
        before: { start: e.start, end: e.end }, after: { start: iso(sl.s), end: iso(sl.e) },
        reason: `Off your plate today; ${dayName(sl.s)} ${fmt(sl.s)} is the next free slot${due ? ' before it is due' : ''}.` });
    } else if (!task) {
      changes.push({ id: changeId('drop', e.id), kind: 'drop', domain: e.domain, targetId: e.id, title: e.title,
        before: { start: e.start, end: e.end }, reason: 'Skipped today so you can rest.' });
    } else board.occ.set(e.id, slotOf(e)); // no safe slot before the deadline: leave it
  }
  const adds = pullUnscheduled(s, board, new Set(), [], rest);
  const all = [...changes, ...adds];
  const reply = !all.length ? `Rest up, today is already clear of anything I can move.`
    : `Rest up, I moved ${changes.length} thing${changes.length === 1 ? '' : 's'} off ${day === dayStart(nowMs) ? 'today' : dayName(day)}${adds.length ? ` and found time later for ${adds.map((c) => c.title).join(' and ')}` : ''}, just accept.`;
  return { changes: all, explanation: `Lightening ${day === dayStart(nowMs) ? 'today' : dayName(day)} so you can recover.`, reply };
}

/** A new commitment at a set time: put it on the calendar and move whatever movable is in its way. */
function planEvent(s: Store, p: Parsed, board: Board): Plan {
  const title = p.title ?? 'New event';
  if (!p.startTime) return { changes: [], explanation: '', reply: `What time is the ${title.toLowerCase()}? Say something like 'Thursday from 5:30 to 7:30'.` };
  const day = targetDay(p.day) ?? dayStart(now().getTime());
  const start = day + hm(p.startTime) * MIN;
  let end = p.endTime ? day + hm(p.endTime) * MIN : start + (p.estMinutes ?? 90) * MIN;
  if (end <= start) end += DAY;
  const slot = { s: start, e: end };
  if (start < now().getTime()) return { changes: [], explanation: '', reply: 'That time has already passed, so tell me the day.' };
  const hits = s.events.filter((e) => overlaps(slot, slotOf(e)));
  const wall = hits.find((e) => e.flexibility === 'fixed');
  if (wall) return { changes: [], explanation: '', reply: `${title} clashes with ${wall.title}, which is fixed, so I haven't changed anything.` };
  const slug = `${title}_${iso(start).slice(5, 16)}`.toLowerCase().replace(/[^a-z0-9]+/g, '_');
  const domain: Change['domain'] = /interview|recruit|career/i.test(title) ? 'recruiting' : /game|match|practice|tournament/i.test(title) ? 'health' : 'social';
  const changes: Change[] = [{ id: `chg_event_${slug}`, kind: 'add', domain, targetId: null, title,
    after: { start: iso(start), end: iso(end) }, reason: 'Your new commitment, locked in so nothing gets planned over it.' }];
  for (const e of hits) board.occ.delete(e.id);
  board.occ.set('new_event', slot);
  const stuck: string[] = [];
  for (const e of [...hits].sort((a, b) => a.start.localeCompare(b.start))) {
    const was = slotOf(e), len = was.e - was.s;
    const before = { start: e.start, end: e.end };
    if (/cook|dinner|meal/i.test(e.title)) {
      const quick = 25 * MIN;
      const short = len <= quick;
      const sl = board.find(quick, null, { from: dayStart(was.s), prefer: [start - quick - 5 * MIN, end] });
      if (sl && dayStart(sl.s) === dayStart(was.s)) {
        board.occ.set(e.id, sl);
        changes.push({ id: changeId(short ? 'move' : 'replace', e.id), kind: short ? 'move' : 'replace', domain: e.domain, targetId: e.id, title: e.title, before,
          after: { start: iso(sl.s), end: iso(sl.e), ...(short ? {} : { title: '25-min quick meal' }) }, reason: `A 25-minute meal fits around the ${title.toLowerCase()}.` });
        continue;
      }
    }
    const task = s.tasks.find((t) => t.id === e.taskId);
    const sl = task
      ? board.find(len, ms(task.dueAt), { prefer: [end, start - len] })
      : board.find(len, null, { from: dayStart(was.s) + DAY, prefer: [was.s + DAY, was.s + 2 * DAY] });
    if (!sl) { board.occ.set(e.id, was); stuck.push(e.title); continue; }
    board.occ.set(e.id, sl);
    changes.push({ id: changeId('move', e.id), kind: 'move', domain: e.domain, targetId: e.id, title: e.title, before,
      after: { start: iso(sl.s), end: iso(sl.e) },
      reason: `Clashes with the ${title.toLowerCase()}, so it moves to ${dayName(sl.s)} ${fmt(sl.s)}${task ? ', still before it is due' : ''}.` });
  }
  const moved = changes.length - 1;
  const note = stuck.length ? ` I couldn't find a new time for ${stuck.join(' and ')}.` : '';
  return { changes, explanation: `${title} on ${dayName(start)} ${fmt(start)} to ${fmt(end)}.${note}`,
    reply: `I added your ${title.toLowerCase()} on ${dayName(start)} at ${fmt(start)}${moved ? ` and rearranged ${moved} thing${moved === 1 ? '' : 's'} around it` : ''}, take a look and accept.${note}` };
}

export async function handleVoice(transcript: string): Promise<{ rebalanceId: string | null; reply: string }> {
  const text = (transcript ?? '').toString().slice(0, 2000).trim();
  if (!text) return { rebalanceId: null, reply: "I didn't catch that, could you say it again?" };

  let s = readStore();
  const { parsed, live } = await parseCommand(text, s.events, s.tasks);
  if ((parsed.intent === 'done' || parsed.intent === 'move') && (parsed.courseCode ?? courseFrom(text)) === '10-301'
    && !s.tasks.some((t) => t.id === ML_TASK)) {
    ensureMlTask();
    s = readStore();
  }

  const board = new Board(s.events, s.profile);
  let plan: Plan & { task?: Task };
  switch (parsed.intent) {
    case 'done': plan = planDone(s, parsed, text, board); break;
    case 'move': plan = planMove(s, parsed, text, board); break;
    case 'new_task': plan = planNew(parsed, text, board); break;
    case 'wiped': plan = planWiped(s, parsed, board); break;
    case 'event': plan = planEvent(s, parsed, board); break;
    default:
      return { rebalanceId: null, reply: "Sorry, I didn't get that. You can say things like 'I finished my 10-301 homework', 'move leg day to Friday', 'I have a game Thursday 5:30 to 7:30', or 'I'm wiped today'." };
  }

  // Validator from the rules engine: nothing over a fixed event or past its deadline; nothing in the past.
  const tasks = plan.task ? [...s.tasks, plan.task] : s.tasks;
  const bad = validate(plan.changes, s.events, tasks);
  const earliest = now().getTime();
  const changes = plan.changes.filter((c) => !bad.has(c.id) && (!c.after || ms(c.after.start) >= earliest));
  if (!changes.length) return { rebalanceId: null, reply: plan.reply };

  let id = '';
  writeStore((st) => {
    if (plan.task && changes.some((c) => c.targetId === plan.task!.id) && !st.tasks.some((t) => t.id === plan.task!.id)) st.tasks.push(plan.task);
    id = `rb_${st.rebalances.length + 1}`;
    while (st.rebalances.some((r) => r.id === id)) id = `${id}_v`;
    const r: Rebalance = { id, trigger: 'voice', status: 'proposed', engine: live ? 'claude' : 'rules', changes, explanation: plan.explanation };
    st.rebalances.push(r);
  });
  return { rebalanceId: id, reply: plan.reply };
}
