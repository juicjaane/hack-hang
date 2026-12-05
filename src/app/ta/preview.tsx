"use client";
import { useState } from "react";
import type { Rebalance } from "@/lib/types";
import { timeLabel } from "@/modules/c/schedule";
export default function Preview({ openingId }: { openingId: string }) {
  const [preview, setPreview] = useState<Rebalance | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function run() {
    setBusy(true);
    setError("");
    try {
      const r = await fetch("/api/c/ta-preview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ openingId }),
      });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error);
      setPreview(data.preview);
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Could not preview. Try again.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="mt-5">
      <button
        disabled={busy}
        onClick={run}
        className="ml-btn ml-btn-primary text-sm"
      >
        {busy ? "Previewing…" : "Preview my week"}
      </button>
      <p role="status" className="mt-2 text-sm text-(--danger)">
        {error}
      </p>
      {preview && (
        <div className="mt-3 rounded-xl border border-(--border) bg-(--surface-raise) p-4">
          <h3 className="font-semibold">
            Meeting preview · calendar unchanged
          </h3>
          <p className="mt-2 text-sm">{preview.explanation}</p>
          <ul className="mt-3 space-y-2 text-sm">
            {preview.changes.map((c) => (
              <li key={c.id}>
                {c.title}
                {c.after &&
                  <span className="ml-mono ml-muted"> · {timeLabel(c.after.start)}–{timeLabel(c.after.end)}</span>}
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs ml-muted">
            This previews meeting times only. Grading and preparation hours are
            included in the load estimate, but are not scheduled here.
          </p>
        </div>
      )}
    </div>
  );
}
