// Canonical demo data. Maya and every classmate are fictional.
import type { Change, Classmate, Domain, Event, Lab, Store, TaOpening, Task } from '@/lib/types';
import labs from './opportunities.json';

/** Demo week: day 7 = Mon 2026-12-07, day 13 = Sun. */
export const at = (day: number, time: string) => `2026-12-${String(day).padStart(2, '0')}T${time}:00-05:00`;

function ev(id: string, title: string, domain: Domain, day: number, start: string, end: string,
  extra: Partial<Event> = {}): Event {
  return { id, title, domain, start: at(day, start), end: at(day, end), flexibility: 'movable', source: 'fixture', ...extra };
}

const courses: [string, number[], string, string][] = [
  ['15-213', [8, 10], '14:00', '15:20'],
  ['15-251', [7, 9], '13:00', '14:20'],
  ['21-241', [7, 9, 11], '11:00', '11:50'],
  ['10-301', [7, 9], '16:00', '17:20'],
  ['76-101', [8, 10], '12:00', '13:20'],
];

const events: Event[] = [
  ...courses.flatMap(([code, days, s, e]) => days.map((d) =>
    ev(`evt_${code.replace('-', '')}_${d}`, `${code} lecture`, 'academics', d, s, e, { flexibility: 'fixed' }))),
  ev('evt_gym_push_mon', 'Gym: push', 'health', 7, '18:00', '19:00'),
  ev('evt_gym_pull_tue', 'Gym: pull', 'health', 8, '18:00', '19:00'),
  ev('evt_gym_legs_thu', 'Gym: legs', 'health', 10, '17:30', '18:30'),
  ev('evt_gym_full_sat', 'Gym: full body', 'health', 12, '12:00', '13:00'),
  ev('evt_cook_thu', 'Cook dinner', 'health', 10, '18:30', '19:30'),
  ev('evt_discord_thu', '15-213 Discord game night', 'social', 10, '20:00', '21:00'),
  ev('blk_malloc_thu', '15-213 Malloc Lab', 'academics', 10, '15:30', '17:30', { place: 'Sorrells', taskId: 'task_15213_malloc' }),
];

const tasks: Task[] = [
  { id: 'task_15213_malloc', externalId: '15213_malloc', title: '15-213 Malloc Lab', domain: 'academics', courseCode: '15-213', dueAt: at(10, '23:59'), estMinutes: 120, priority: 5, source: 'fixture' },
  { id: 'task_15251_hw10', externalId: '15251_hw10', title: '15-251 Homework 10', domain: 'academics', courseCode: '15-251', dueAt: at(11, '22:00'), estMinutes: 180, priority: 4, source: 'fixture' },
];

const classmates: Classmate[] = [
  { id: 'classmate_priya', name: 'Priya S.', course: '15-213', section: 'C', place: 'Gates', windows: [{ start: at(10, '20:30'), end: at(10, '23:30') }] },
  { id: 'classmate_leo', name: 'Leo M.', course: '15-213', section: 'C', place: 'Gates', windows: [{ start: at(10, '21:00'), end: at(10, '23:00') }] },
  { id: 'classmate_sam', name: 'Sam K.', course: '15-213', section: 'A', place: 'Hunt', windows: [{ start: at(10, '15:00'), end: at(10, '17:00') }] },
];

const ta: TaOpening[] = [
  { id: 'ta_15122', course: '15-122', hoursPerWeek: 8, meetings: [{ start: at(9, '18:30'), end: at(9, '19:20'), label: 'Recitation' }, { start: at(11, '15:00'), end: at(11, '17:00'), label: 'Office hours' }], duties: ['Recitation', 'Office hours', 'Grading'], pay: 'Hourly (seeded)' },
  { id: 'ta_15213', course: '15-213', hoursPerWeek: 10, meetings: [{ start: at(8, '14:30'), end: at(8, '15:20'), label: 'Recitation' }], duties: ['Recitation', 'Lab help'], pay: 'Hourly (seeded)' },
  { id: 'ta_15251', course: '15-251', hoursPerWeek: 10, meetings: [{ start: at(7, '13:00'), end: at(7, '14:20'), label: 'Recitation' }], duties: ['Grading', 'Office hours'], pay: 'Hourly (seeded)' },
];

export const MAYA: Store = {
  profile: {
    wake: '10:00', sleep: '02:00', chronotype: 'night owl',
    deepWork: { place: 'Gates', start: '21:00', end: '23:00' },
    gym: { mon: { type: 'push', start: '18:00' }, tue: { type: 'pull', start: '18:00' }, thu: { type: 'legs', start: '17:30' }, sat: { type: 'full', start: '12:00' } },
    cuisines: ['thai', 'korean'], foodBudget: 60,
    interests: ['storage', 'distributed systems', 'operating systems'],
    priorUniversity: 'Penn State', level: 'undergrad', units: 56, extraHours: 6,
  },
  facts: [
    { key: 'chronotype', label: 'Night owl', source: 'stated' },
    { key: 'deep_work', label: 'Deep work at Gates 9-11pm', source: 'stated' },
    { key: 'gym', label: 'Legs on Thursday', source: 'stated' },
    { key: 'cuisine', label: 'Loves Thai', source: 'stated' },
    { key: 'food_budget', label: '$60/week on food', source: 'stated' },
    { key: 'submit_time', label: 'Submits 15-213 labs 11pm-1am', source: 'learned' },
  ],
  events, tasks,
  applications: [
    { id: 'app_citadel', company: 'Citadel', role: 'Software Engineer Intern', stage: 'applied' },
    { id: 'app_twosigma', company: 'Two Sigma', role: 'Software Engineer Intern', stage: 'interview' },
  ],
  rebalances: [], labs: labs as Lab[], classmates, ta, connections: {},
};

const move = (day: number, start: string, end: string) => ({ start: at(day, start), end: at(day, end) });

export const DEMO_REBALANCE: Change[] = [
  { id: 'chg_oa_prep_add', kind: 'add', domain: 'recruiting', targetId: 'task_janestreet_oa_prep', title: 'Jane Street OA prep', after: { ...move(10, '15:30', '16:30'), place: 'Sorrells' }, reason: 'A warm-up block before the OA, in the slot your lab block used.' },
  { id: 'chg_oa_add', kind: 'add', domain: 'recruiting', targetId: 'task_janestreet_oa', title: 'Jane Street OA', after: { ...move(10, '19:00', '20:30'), place: 'Home' }, reason: 'The OA is due tonight, so it gets a quiet 90 minutes first.' },
  { id: 'chg_malloc_move', kind: 'move', domain: 'academics', targetId: 'blk_malloc_thu', title: '15-213 Malloc Lab', before: move(10, '15:30', '17:30'), after: { ...move(10, '21:00', '23:00'), place: 'Gates', partners: ['Priya S.', 'Leo M.'] }, reason: 'Your 9pm Gates block, with two people from your section.' },
  { id: 'chg_legs_move', kind: 'move', domain: 'health', targetId: 'evt_gym_legs_thu', title: 'Gym: legs', before: move(10, '17:30', '18:30'), after: move(11, '17:30', '18:30'), reason: 'Leg day moves to Friday so Thursday can breathe.' },
  { id: 'chg_meal_replace', kind: 'replace', domain: 'health', targetId: 'evt_cook_thu', title: 'Cook dinner', before: move(10, '18:30', '19:30'), after: { ...move(10, '18:00', '18:25'), title: '25-min Thai meal prep' }, reason: 'A quick Thai prep replaces an hour of cooking.' },
  { id: 'chg_discord_move', kind: 'move', domain: 'social', targetId: 'evt_discord_thu', title: '15-213 Discord game night', before: move(10, '20:00', '21:00'), after: move(12, '20:00', '21:00'), reason: 'Game night moves to Saturday, not dropped.' },
];
