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
          className="ml-btn ml-btn-primary"
        >
          {busy ? "Matching…" : "Personalize matches"}
        </button>
        <p role="status" className="text-sm ml-muted">
          {message}
        </p>
      </div>
      {!matches.length && (
        <div className="ml-card">
          No research profiles loaded yet. Use Reset demo after the research
          data has been refreshed.
        </div>
      )}
      <div className="grid gap-5">
        {matches.map(({ lab, reason }, i) => (
          <article
            key={lab.id}
            className="ml-card ml-card-hover"
          >
            <p className="ml-eyebrow">
              Research match {i + 1}
            </p>
            <h2 className="mt-2 text-xl font-semibold">{lab.name}</h2>
            <p className="mt-1 text-sm ml-muted">{lab.pi}</p>
            <p className="mt-4">{lab.summary}</p>
            <p className="mt-3 rounded-xl border border-(--border) bg-(--surface-raise) p-4 text-sm">
              {reason}
            </p>
            <p className="mt-4 text-sm">
              <span className="ml-chip">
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
                    className="ml-chip ml-chip-accent"
                  >
                    PhD contact: {p.name}
                  </a>
                ))}
              {!lab.people.some((p) => p.role === "phd" && p.url) && (
                <span className="ml-muted">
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
                    className="ml-link"
                  >
                    {p.title}
                  </a>{" "}
                  <span className="ml-mono ml-muted">({p.year})</span>
                </li>
              ))}
            </ul>
            <p className="mt-5 text-xs ml-muted">
              <a
                href={lab.sourceUrl}
                target="_blank"
                rel="noreferrer"
                className="ml-link"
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
