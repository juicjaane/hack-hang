"use client";
import { useState } from "react";
export default function Draft({ labId }: { labId: string }) {
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  async function generate() {
    setBusy(true);
    setStatus("Writing your draft…");
    try {
      const r = await fetch("/api/c/draft", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ labId }),
      });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error);
      setDraft(data.body);
      setStatus(
        `${data.words} words · ${data.live ? "AI draft" : "Template draft"} · Review before sending`,
      );
    } catch (e) {
      setStatus(
        e instanceof Error ? e.message : "Could not create a draft. Try again.",
      );
    } finally {
      setBusy(false);
    }
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(draft);
      setStatus("Copied. Nothing has been sent.");
    } catch {
      setStatus("Copy unavailable. Select and copy the draft below.");
    }
  }
  return (
    <div className="mt-5 border-t border-(--border) pt-5">
      <button
        disabled={busy}
        onClick={generate}
        className="ml-btn ml-btn-ghost text-sm"
      >
        {busy ? "Drafting…" : "Draft email"}
      </button>
      <p role="status" className="mt-2 text-xs ml-muted">
        {status}
      </p>
      {draft && (
        <>
          <textarea
            aria-label="Outreach draft"
            readOnly
            value={draft}
            rows={9}
            className="ml-input mt-3"
          />
          <button
            onClick={copy}
            className="ml-btn ml-btn-primary mt-2 text-sm"
          >
            Copy draft
          </button>
        </>
      )}
    </div>
  );
}
