"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
export default function Join() {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const router = useRouter();
  async function join() {
    setBusy(true);
    try {
      const r = await fetch("/api/c/community", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accept: true }),
      });
      const data = await r.json();
      setMessage(data.message || data.error);
      if (r.ok) router.refresh();
    } catch {
      setMessage("Could not join. Please try again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="mt-5">
      <button
        onClick={join}
        disabled={busy}
        className="ml-btn ml-btn-primary"
      >
        {busy ? "Joining…" : "Join study group"}
      </button>
      <p role="status" className="mt-3 text-sm ml-muted">
        {message}
      </p>
    </div>
  );
}
