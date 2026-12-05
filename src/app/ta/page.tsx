import { readStore } from "@/lib/store";
import { loadCheck } from "@/seams/load";
import { taConflicts, timeLabel } from "@/modules/c/schedule";
import Preview from "./preview";
export const dynamic = "force-dynamic";
export default function Page() {
  const s = readStore();
  return (
    <section className="mx-auto max-w-5xl space-y-6">
      <header>
        <p className="text-sm uppercase tracking-widest text-teal-600">
          Teach what you know
        </p>
        <h1 className="mt-2 text-3xl font-semibold">
          A TA role that fits your life
        </h1>
        <p className="mt-3 opacity-70">
          Demo listings, not advertised vacancies. Compare meeting conflicts and
          the full weekly workload separately.
        </p>
      </header>
      {!s.ta.length && (
        <p>No TA roles loaded. Reset demo to restore the example listings.</p>
      )}
      <div className="grid gap-5 md:grid-cols-2">
        {s.ta.map((t) => {
          const conflicts = taConflicts(t, s.events);
          const load = loadCheck(t.hoursPerWeek);
          return (
            <article key={t.id} className="rounded-2xl border p-6">
              <p className="text-xs uppercase tracking-wider opacity-60">
                Seeded TA role
              </p>
              <h2 className="mt-2 text-2xl font-semibold">{t.course}</h2>
              <p className="mt-3 font-medium">
                {conflicts.length
                  ? `${conflicts.length} meeting conflict${conflicts.length === 1 ? "" : "s"}`
                  : "Fits meeting schedule"}{" "}
                · +{t.hoursPerWeek} h/wk
              </p>
              <p
                className={`mt-3 rounded-lg p-3 text-sm ${load.status === "over" ? "bg-amber-500/15" : "bg-teal-500/10"}`}
              >
                Weekly load: {load.required} / {load.available} h ·{" "}
                {load.status === "over" ? "Over capacity" : load.status}
                {load.status === "over"
                  ? " — reduce other commitments before taking this role."
                  : ""}
              </p>
              <ul className="mt-4 space-y-2 text-sm">
                {t.meetings.map((m, i) => (
                  <li key={i}>
                    {m.label}: {timeLabel(m.start)}–{timeLabel(m.end)} ET
                  </li>
                ))}
              </ul>
              {conflicts.length > 0 && (
                <ul className="mt-3 text-sm text-amber-700 dark:text-amber-300">
                  {conflicts.map((c, i) => (
                    <li key={i}>
                      {c.meeting} overlaps {c.event}.
                    </li>
                  ))}
                </ul>
              )}
              <p className="mt-4 text-sm opacity-70">
                {t.duties.join(" · ")}
                <br />
                {t.pay}
              </p>
              <Preview openingId={t.id} />
            </article>
          );
        })}
      </div>
    </section>
  );
}
