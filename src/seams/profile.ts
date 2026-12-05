// Owner: A
import { readStore, writeStore } from '@/lib/store';
import type { Profile, ProfileFact } from '@/lib/types';

export function getProfile(): Profile { return readStore().profile; }

export function saveProfileFact(f: ProfileFact, patch?: Partial<Profile>): void {
  writeStore((s) => {
    s.facts = [...s.facts.filter((x) => x.key !== f.key), f];
    if (patch) Object.assign(s.profile, patch);
  });
}
