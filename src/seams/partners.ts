// Owner: C. Keep this synchronous signature for the rebalancer.
import { readStore } from "@/lib/store";
import type { Classmate, Iso } from "@/lib/types";
export function findPartners(
  course: string,
  window: { start: Iso; end: Iso },
): Classmate[] {
  const s = readStore();
  const from = Date.parse(window.start),
    to = Date.parse(window.end);
  if (!Number.isFinite(from) || !Number.isFinite(to) || to <= from) return [];
  const score = (c: Classmate) =>
    (course === "15-213" && c.section === "C" ? 2 : 0) +
    (c.place.toLowerCase() === s.profile.deepWork.place.toLowerCase() ? 1 : 0);
  return s.classmates
    .filter(
      (c) =>
        c.course === course &&
        c.windows.some(
          (w) => Date.parse(w.start) <= from && Date.parse(w.end) >= to,
        ),
    )
    .sort((a, b) => score(b) - score(a));
}
