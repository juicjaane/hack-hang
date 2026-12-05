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
    <div className="mt-6 rounded-xl border bg-white/50 shadow-sm dark:bg-white/5">
      <div className="flex items-center justify-between border-b px-4 py-2 text-xs text-gray-500">
        <span>Question {Math.min(turns.length + (done ? 0 : 1), total)} of {total}</span>
        {live !== null && (
          <span className={`rounded-full px-2 py-0.5 ${live ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
            {live ? 'Live AI' : 'Offline parsing'}
          </span>
        )}
      </div>
      <div className="flex max-h-[60vh] flex-col gap-3 overflow-y-auto p-4">
        {msgs.map((m, i) => (
          <div key={i} className={`flex flex-col ${m.role === 'me' ? 'items-end' : 'items-start'}`}>
            <div className={`max-w-[80%] rounded-2xl px-4 py-2 ${m.role === 'me' ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-900 dark:bg-gray-800 dark:text-gray-100'}`}>{m.text}</div>
            {!!m.facts?.length && (
              <div className="mt-1 flex flex-wrap gap-1">
                {m.facts.map((f) => <span key={f.key} className="rounded-full border border-emerald-300 bg-emerald-50 px-2 py-0.5 text-xs text-emerald-800">Saved: {f.label}</span>)}
              </div>
            )}
          </div>
        ))}
        {busy && <div className="text-sm text-gray-500">Thinking…</div>}
        <div ref={end} />
      </div>
      {error && <p className="px-4 text-sm text-red-600">{error}</p>}
      {done ? (
        <div className="flex items-center justify-between border-t p-4">
          <span className="text-sm">All set. Here is how I see you.</span>
          <Link href="/profile" className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700">See your profile →</Link>
        </div>
      ) : (
        <form onSubmit={send} className="flex gap-2 border-t p-4">
          <input value={input} onChange={(e) => setInput(e.target.value)} disabled={busy} autoFocus
            placeholder="Type your answer…" className="flex-1 rounded-lg border px-3 py-2 text-sm" />
          <button disabled={busy || !input.trim()} className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-50">Send</button>
        </form>
      )}
    </div>
  );
}
