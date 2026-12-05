"use client";
import { useState } from "react";
import Draft from "./draft";
import type { Match } from "@/modules/c/research";
export default function ResearchResults({ initial }: { initial: Match[] }) {
  const [matches, setMatches] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("Matched by your interests.");
  async function rank() {
    setBusy(true);
    setMessage("Reviewing your interests and the papers…");
    try {
      const r = await fetch("/api/c/research", { method: "POST" });
      if (!r.ok) throw new Error();
      const data = await r.json();
      setMatches(data.matches);
      setMessage(
        data.live
          ? "AI-ranked from the sourced papers below."
          : "Showing interest-based matches; AI ranking is unavailable.",
      );
    } catch {
      setMessage("Could not refresh. Your saved matches are still available.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <div className="flex flex-wrap items-center gap-4">
        <button
          onClick={rank}
          disabled={busy || !matches.length}
          className="rounded-lg bg-teal-700 px-4 py-2 text-white disabled:opacity-50"
        >
          {busy ? "Matching…" : "Personalize matches"}
        </button>
        <p role="status" className="text-sm opacity-70">
          {message}
        </p>
      </div>
      {!matches.length && (
        <div className="rounded-xl border p-8">
          No research profiles loaded yet. Use Reset demo after the research
          data has been refreshed.
        </div>
      )}
      <div className="grid gap-5">
        {matches.map(({ lab, reason }, i) => (
          <article
            key={lab.id}
            className="rounded-2xl border border-teal-600/25 p-6"
          >
            <p className="text-xs font-semibold uppercase tracking-widest text-teal-600">
              Research match {i + 1}
            </p>
            <h2 className="mt-2 text-xl font-semibold">{lab.name}</h2>
            <p className="mt-1 text-sm opacity-70">{lab.pi}</p>
            <p className="mt-4">{lab.summary}</p>
            <p className="mt-3 rounded-lg bg-teal-500/10 p-4 text-sm">
              {reason}
            </p>
            <p className="mt-4 text-sm">
              <span className="rounded-full border px-3 py-1">
                Ask about undergraduate opportunities
              </span>
            </p>
            <div className="mt-4 flex flex-wrap gap-2 text-sm">
              {lab.people
                .filter((p) => p.role === "phd" && p.url)
                .map((p) => (
                  <a
                    key={p.name}
                    href={p.url}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-full bg-teal-500/10 px-3 py-1 underline"
                  >
                    PhD contact: {p.name}
                  </a>
                ))}
              {!lab.people.some((p) => p.role === "phd" && p.url) && (
                <span className="opacity-60">
                  No verified warm introduction available.
                </span>
              )}
            </div>
            <ul className="mt-5 space-y-2">
              {lab.papers.map((p) => (
                <li key={p.url} className="text-sm">
                  <a
                    href={p.url}
                    target="_blank"
                    rel="noreferrer"
                    className="underline underline-offset-4"
                  >
                    {p.title}
                  </a>{" "}
                  <span className="opacity-60">({p.year})</span>
                </li>
              ))}
            </ul>
            <p className="mt-5 text-xs opacity-70">
              <a
                href={lab.sourceUrl}
                target="_blank"
                rel="noreferrer"
                className="underline"
              >
                Faculty source
              </a>{" "}
              · Fetched {lab.fetchedAt.slice(0, 10)} · Publication years shown
              above
            </p>
            <Draft labId={lab.id} />
          </article>
        ))}
      </div>
    </>
  );
}
