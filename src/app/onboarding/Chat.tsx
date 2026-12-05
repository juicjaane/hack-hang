'use client';
// Owner: A. Onboarding chat: one question at a time, 4 answers, then a link to /profile.
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import type { ProfileFact } from '@/lib/types';

type Msg = { role: 'bot' | 'me'; text: string; facts?: ProfileFact[] };

export function Chat({ first, total }: { first: string; total: number }) {
  const [msgs, setMsgs] = useState<Msg[]>([{ role: 'bot', text: first }]);
  const [turns, setTurns] = useState<{ q: string; a: string }[]>([]);
  const [question, setQuestion] = useState<string | null>(first);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [live, setLive] = useState<boolean | null>(null);
  const [error, setError] = useState<string | null>(null);
  const end = useRef<HTMLDivElement>(null);
  // Block body: newer browsers return a Promise from scrollIntoView, which an effect must not return.
  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth' }); }, [msgs, busy]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const answer = input.trim();
    if (!answer || !question || busy) return;
    setBusy(true); setError(null); setInput('');
    setMsgs((m) => [...m, { role: 'me', text: answer }]);
    try {
      const res = await fetch('/api/a/onboarding', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ step: turns.length, answer, transcript: turns }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as { saved: ProfileFact[]; reply: string | null; next: string | null; live: boolean };
      setLive(data.live);
      setTurns((t) => [...t, { q: question, a: answer }]);
      setMsgs((m) => [
        ...m,
        { role: 'bot', text: data.reply ?? (data.saved.length ? 'Got it.' : "Noted. I'll learn more as we go."), facts: data.saved },
        ...(data.next ? [{ role: 'bot' as const, text: data.next }] : []),
      ]);
      setQuestion(data.next);
    } catch (err) {
      setMsgs((m) => m.slice(0, -1));
      setInput(answer);
      setError(`Could not save that answer (${(err as Error).message}). Try again.`);
    } finally {
      setBusy(false);
    }
  }

  const done = question === null;
  return (
    <div className="ml-card mt-6 !p-0 overflow-hidden">
      <div className="flex items-center justify-between border-b border-(--border) px-4 py-2.5 text-xs ml-muted">
        <span className="ml-mono">Question {Math.min(turns.length + (done ? 0 : 1), total)} of {total}</span>
        {live !== null && (
          <span className={live ? 'ml-chip ml-chip-accent' : 'ml-chip'}>
            {live ? 'Live AI' : 'Offline parsing'}
          </span>
        )}
      </div>
      <div className="flex max-h-[60vh] flex-col gap-3 overflow-y-auto p-4">
        {msgs.map((m, i) => (
          <div key={i} className={`flex flex-col ${m.role === 'me' ? 'items-end' : 'items-start'}`}>
            <div className={`max-w-[80%] rounded-2xl px-4 py-2 text-sm ${m.role === 'me' ? 'ml-bubble-me' : 'ml-bubble-bot'}`}>{m.text}</div>
            {!!m.facts?.length && (
              <div className="mt-1 flex flex-wrap gap-1">
                {m.facts.map((f) => <span key={f.key} className="ml-chip ml-chip-accent">Saved: {f.label}</span>)}
              </div>
            )}
          </div>
        ))}
        {busy && <div className="text-sm ml-muted">Thinking…</div>}
        <div ref={end} />
      </div>
      {error && <p className="px-4 pb-2 text-sm text-(--danger)">{error}</p>}
      {done ? (
        <div className="flex items-center justify-between border-t border-(--border) p-4">
          <span className="text-sm">All set. Here is how I see you.</span>
          <Link href="/profile" className="ml-btn ml-btn-primary text-sm">See your profile →</Link>
        </div>
      ) : (
        <form onSubmit={send} className="flex gap-2 border-t border-(--border) p-4">
          <input value={input} onChange={(e) => setInput(e.target.value)} disabled={busy} autoFocus
            placeholder="Type your answer…" className="ml-input flex-1" />
          <button disabled={busy || !input.trim()} className="ml-btn ml-btn-primary text-sm">Send</button>
        </form>
      )}
    </div>
  );
}
