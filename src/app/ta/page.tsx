import { readStore } from "@/lib/store";
import { loadCheck } from "@/seams/load";
import { taConflicts, timeLabel } from "@/modules/c/schedule";
import Preview from "./preview";
export const dynamic = "force-dynamic";
export default function Page() {
  const s = readStore();
  return (
    <section className="mx-auto max-w-5xl space-y-8">
      <header>
        <p className="ml-eyebrow">Teach what you know</p>
        <h1 className="mt-2 text-3xl font-semibold">
          A TA role that fits your life
        </h1>
        <p className="mt-3 text-sm ml-muted">
          Demo listings, not advertised vacancies. Compare meeting conflicts
          and the full weekly workload separately.
        </p>
      </header>
      {!s.ta.length && (
        <p className="ml-muted">No TA roles loaded. Reset demo to restore the example listings.</p>
      )}
      <div className="grid gap-5 md:grid-cols-2">
        {s.ta.map((t) => {
          const conflicts = taConflicts(t, s.events);
          const load = loadCheck(t.hoursPerWeek);
          const over = load.status === "over";
          return (
            <article key={t.id} className="ml-card ml-card-hover">
              <p className="ml-eyebrow">
                Seeded TA role
              </p>
              <h2 className="mt-2 text-2xl font-semibold">{t.course}</h2>
              <p className="mt-3 font-medium">
                {conflicts.length
                  ? `${conflicts.length} meeting conflict${conflicts.length === 1 ? "" : "s"}`
                  : "Fits meeting schedule"}{" "}
                · <span className="ml-mono">+{t.hoursPerWeek} h/wk</span>
              </p>
              <p
                className={`mt-3 rounded-xl border p-3 text-sm ${over ? "ml-card-danger" : "border-(--border) bg-(--surface-raise)"}`}
              >
                <span className="ml-mono">Weekly load: {load.required}/{load.available}h</span> ·{" "}
                {over ? "Over capacity" : load.status === "ok" ? "On track" : "Tight"}
                {over
                  ? " — reduce other commitments before taking this role."
                  : ""}
              </p>
              <ul className="mt-4 space-y-2 text-sm ml-muted">
                {t.meetings.map((m, i) => (
                  <li key={i} className="ml-mono">
                    {m.label}: {timeLabel(m.start)}–{timeLabel(m.end)} ET
                  </li>
                ))}
              </ul>
              {conflicts.length > 0 && (
                <ul className="mt-3 text-sm text-(--danger)">
                  {conflicts.map((c, i) => (
                    <li key={i}>
                      {c.meeting} overlaps {c.event}.
                    </li>
                  ))}
                </ul>
              )}
              <p className="mt-4 text-sm ml-muted">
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
