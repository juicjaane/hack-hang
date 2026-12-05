// Reads a job screenshot on this computer (no API key needed) and guesses the application details.
import path from 'node:path';
import { createWorker } from 'tesseract.js';
import { now } from '@/lib/clock';
import type { Application, Iso } from '@/lib/types';

export interface Draft { company: string; role: string; stage: Application['stage']; deadline: Iso | null }

export async function readText(bytes: Buffer): Promise<string> {
  const worker = await createWorker('eng', 1, {
    langPath: path.join(process.cwd(), 'node_modules/@tesseract.js-data/eng/4.0.0_best_int'),
    cacheMethod: 'none', gzip: true,
  });
  try { return (await worker.recognize(bytes)).data.text; } finally { await worker.terminate(); }
}

const KNOWN = ['Jane Street', 'Two Sigma', 'Citadel', 'Hudson River Trading', 'Google', 'Meta', 'Amazon', 'Microsoft', 'Apple', 'Netflix',
  'Nvidia', 'Stripe', 'Databricks', 'Snowflake', 'OpenAI', 'Anthropic', 'Uber', 'Lyft', 'Airbnb', 'DoorDash', 'Salesforce', 'Adobe', 'Oracle',
  'IBM', 'Intel', 'AMD', 'Qualcomm', 'Tesla', 'SpaceX', 'Palantir', 'Bloomberg', 'Goldman Sachs', 'Morgan Stanley', 'JPMorgan', 'Capital One',
  'LinkedIn', 'TikTok', 'ByteDance', 'Roblox', 'Figma', 'Notion', 'Ramp', 'Datadog', 'Cloudflare', 'MongoDB', 'Atlassian', 'Cisco', 'Samsung',
  'Optiver', 'IMC', 'DRW', 'Akuna Capital', 'Duolingo', 'Pinterest', 'Reddit', 'Snap', 'Spotify', 'PayPal', 'Visa', 'Mastercard', 'Deloitte', 'Accenture'];

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const pad = (n: number) => String(n).padStart(2, '0');

function findDeadline(text: string): Iso | null {
  const date = String.raw`(?:(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+(\d{1,2})(?:st|nd|rd|th)?|(\d{1,2})\/(\d{1,2}))(?:,?\s*\/?(20\d{2}))?`;
  const cue = new RegExp(String.raw`(?:due|deadline|by|before|expires?|complete|scheduled|interview)[^\n]{0,80}?\b${date}`, 'i');
  const m = text.replace(/\n/g, ' ').match(cue) ?? text.match(new RegExp(String.raw`\b${date}`, 'i'));
  if (!m) return null;
  const month = m[1] ? MONTHS.indexOf(m[1].toLowerCase()) + 1 : Number(m[3]);
  const day = Number(m[2] ?? m[4]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  const after = text.replace(/\n/g, ' ').slice((m.index ?? 0) + m[0].length, (m.index ?? 0) + m[0].length + 30);
  const t = after.match(/\b(\d{1,2})(?::(\d{2}))?\s*([ap])\.?\s?m/i);
  const hour = t ? (Number(t[1]) % 12) + (t[3].toLowerCase() === 'p' ? 12 : 0) : 23;
  const minute = t ? Number(t[2] ?? 0) : 59;
  const iso = (y: number) => `${y}-${pad(month)}-${pad(day)}T${pad(hour)}:${pad(minute)}:00-05:00`;
  if (m[5]) return iso(Number(m[5]));
  const year = now().getUTCFullYear();
  return new Date(iso(year)).getTime() < now().getTime() - 30 * 86_400_000 ? iso(year + 1) : iso(year);
}

export function parseJobText(text: string): Draft {
  const flat = text.replace(/[ \t]+/g, ' ');
  const lines = flat.split('\n').map((l) => l.trim()).filter(Boolean);
  const one = lines.join(' ');
  const stage: Draft['stage'] =
    /unfortunately|not (be )?moving forward|other candidates|regret to inform/i.test(one) ? 'rejected'
    : /pleased to offer|offer letter|congratulations[^.]{0,60}offer/i.test(one) ? 'offer'
    : /online assessment|\bOA\b|hackerrank|codesignal|coding (challenge|assessment|test)|take[- ]home/i.test(one) ? 'oa'
    : /interview/i.test(one) ? 'interview'
    : /thank(s| you) for (applying|your application)|application (has been )?(received|submitted)|\bapplied\b/i.test(one) ? 'applied'
    : 'saved';
  const known = KNOWN.map((k) => ({ k, i: one.search(new RegExp(`\\b${k}\\b`, 'i')) })).filter((x) => x.i >= 0).sort((a, b) => a.i - b.i)[0]?.k;
  const named = one.match(/(?:applying to|application (?:to|at|with)|interest in|interview with|assessment (?:from|for)|position at|role at|intern(?:ship)? at| at )\s*([A-Z][\w&.\-]*(?:\s+[A-Z][\w&.\-]*){0,2})/)?.[1];
  const company = known ?? named?.replace(/[.,!]+$/, '') ?? '';
  const TITLE = /((?:[A-Z][\w+\/\-]*\s+){0,4}(?:Intern(?:ship)?|Engineer(?:ing)?(?:\s+Intern(?:ship)?)?|Developer(?:\s+Intern)?|Analyst(?:\s+Intern)?|Scientist(?:\s+Intern)?|Researcher|Manager(?:\s+Intern)?|Trader(?:\s+Intern)?|Designer(?:\s+Intern)?))\b/;
  const role = (lines.map((l) => l.match(TITLE)?.[1]).find(Boolean) ?? '').replace(/^(?:(?:The|Our|Your|For|A|An)\s+)+/, '').trim();
  return { company, role, stage, deadline: findDeadline(flat) };
}
