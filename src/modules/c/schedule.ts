import type { Event, TaOpening } from "@/lib/types";
export function overlaps(
  a: { start: string; end: string },
  b: { start: string; end: string },
) {
  return (
    Date.parse(a.start) < Date.parse(b.end) &&
    Date.parse(b.start) < Date.parse(a.end)
  );
}
export function taConflicts(opening: TaOpening, events: Event[]) {
  return opening.meetings.flatMap((m) =>
    events
      .filter((e) => e.flexibility === "fixed" && overlaps(m, e))
      .map((e) => ({ meeting: m.label, event: e.title })),
  );
}
export function meetingEvents(opening: TaOpening): Event[] {
  return opening.meetings.map((m, i) => ({
    id: `ta_preview_${opening.id}_${i}`,
    title: `${opening.course} TA: ${m.label}`,
    domain: "academics",
    start: m.start,
    end: m.end,
    flexibility: "fixed",
    source: "fixture",
  }));
}
export function timeLabel(iso: string) {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "America/New_York",
    weekday: "short",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(iso));
}
