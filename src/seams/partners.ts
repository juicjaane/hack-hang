// Owner: C. Stub: replace the body, keep the signature.
import { readStore } from '@/lib/store';
import type { Classmate, Iso } from '@/lib/types';

export function findPartners(course: string, window: { start: Iso; end: Iso }): Classmate[] {
  const from = new Date(window.start), to = new Date(window.end);
  return readStore().classmates.filter((c) => c.course === course &&
    c.windows.some((w) => new Date(w.start) <= from && new Date(w.end) >= to));
}
