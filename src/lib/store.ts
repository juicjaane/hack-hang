import fs from 'node:fs';
import path from 'node:path';
import { MAYA } from '@/fixtures/maya';
import type { Store } from './types';

const FILE = path.join(process.cwd(), 'data', 'store.json');

function save(s: Store): Store {
  fs.mkdirSync(path.dirname(FILE), { recursive: true });
  fs.writeFileSync(FILE, JSON.stringify(s, null, 2));
  return s;
}

export function readStore(): Store {
  if (!fs.existsSync(FILE)) return save(structuredClone(MAYA));
  return JSON.parse(fs.readFileSync(FILE, 'utf8')) as Store;
}

export function writeStore(mutate: (s: Store) => void): Store {
  const s = readStore();
  mutate(s);
  return save(s);
}

export function resetStore(mode: 'full' | 'pre_onboarding' = 'full'): Store {
  const s = structuredClone(MAYA);
  if (mode === 'pre_onboarding') s.facts = s.facts.filter((f) => f.source === 'learned');
  return save(s);
}
