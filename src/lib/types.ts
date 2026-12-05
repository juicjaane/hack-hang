export type Domain = 'academics'|'recruiting'|'health'|'social'|'research';
export type Iso = string; // ISO with offset, America/New_York (-05:00)
export type Src = 'fixture'|'gcal'|'canvas'|'screenshot'|'rebalancer'|'community';
export interface Event { id: string; title: string; domain: Domain; start: Iso; end: Iso; place?: string;
  flexibility: 'fixed'|'movable'; source: Src; partners?: string[]; taskId?: string }
export interface Task { id: string; title: string; domain: Domain; dueAt: Iso; estMinutes: number;
  priority: 1|2|3|4|5; source: Src; externalId: string; courseCode?: string }
export interface Profile { wake: string; sleep: string; chronotype: string;
  deepWork: { place: string; start: string; end: string }; gym: Record<string, { type: string; start: string }>;
  cuisines: string[]; foodBudget: number; interests: string[]; priorUniversity: string;
  level: 'undergrad'; units: number; extraHours: number }
export interface ProfileFact { key: string; label: string; source: 'stated'|'learned' }
export interface Application { id: string; company: string; role: string;
  stage: 'saved'|'applied'|'oa'|'interview'|'offer'|'rejected'; deadline?: Iso }
export interface Change { id: string; kind: 'add'|'move'|'replace'|'drop'; domain: Domain;
  targetId: string | null; title: string; before?: { start: Iso; end: Iso };
  after?: { start: Iso; end: Iso; place?: string; partners?: string[]; title?: string }; reason: string }
export interface Rebalance { id: string; trigger: string; changes: Change[]; explanation: string;
  status: 'proposed'|'accepted'|'preview'; engine: 'stub'|'rules'|'claude' }
export interface Lab { id: string; name: string; pi: string; url: string; summary: string; levels: string[];
  people: { name: string; role: 'faculty'|'phd'; almaMaters?: string[]; url?: string }[];
  papers: { title: string; year: number; url: string }[]; sourceUrl: string; fetchedAt: Iso }
export interface Classmate { id: string; name: string; course: string; section: string; place: string;
  windows: { start: Iso; end: Iso }[] }
export interface TaOpening { id: string; course: string; hoursPerWeek: number;
  meetings: { start: Iso; end: Iso; label: string }[]; duties: string[]; pay: string }
export interface Store { profile: Profile; facts: ProfileFact[]; events: Event[]; tasks: Task[];
  applications: Application[]; rebalances: Rebalance[]; labs: Lab[]; classmates: Classmate[];
  ta: TaOpening[]; connections: Record<string, string> }
