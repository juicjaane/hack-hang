'use client';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';

// Browser speech recognition (Chrome, Safari). Not in the TypeScript DOM types.
interface Recognition {
  lang: string; interimResults: boolean; start(): void; stop(): void;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
}

export function VoiceAgent() {
  const router = useRouter();
  const rec = useRef<Recognition | null>(null);
  const [state, setState] = useState<'idle' | 'listening' | 'thinking'>('idle');
  const [text, setText] = useState('');
  const [reply, setReply] = useState('');

  const send = useCallback(async (transcript: string) => {
    if (!transcript.trim()) { setState('idle'); return; }
    setState('thinking'); setReply('');
    try {
      const res = await fetch('/api/b/voice', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ transcript }) });
      if (!res.ok) throw new Error();
      const out = await res.json();
      setReply(out.reply);
      window.speechSynthesis?.speak(new SpeechSynthesisUtterance(out.reply));
      if (out.rebalanceId) { router.push(`/week?rebalance=${out.rebalanceId}`); router.refresh(); }
    } catch {
      setReply('Something went wrong. Please try again.');
    } finally { setState('idle'); }
  }, [router]);

  const toggle = useCallback(() => {
    if (rec.current) { rec.current.stop(); return; }
    const w = window as unknown as { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };
    const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!Ctor) { setReply('Voice input needs Chrome or Safari. Type your command instead.'); return; }
    const r = new Ctor();
    let heard = '', failed = false;
    r.lang = 'en-US'; r.interimResults = true;
    r.onresult = (e) => { heard = Array.from(e.results, (x) => x[0].transcript).join(' '); setText(heard); };
    r.onerror = (e) => { failed = true; setReply(e.error === 'not-allowed' ? 'Allow microphone access, then try again.' : `Couldn't hear you (${e.error}). You can type instead.`); };
    r.onend = () => { rec.current = null; if (failed) setState('idle'); else void send(heard); };
    rec.current = r;
    window.speechSynthesis?.cancel();
    setText(''); setReply(''); setState('listening');
    r.start();
  }, [send]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== 'v' || e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      toggle();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [toggle]);

  return (
    <div className="ml-card mt-4 flex flex-wrap items-center gap-3">
      <button onClick={toggle} disabled={state === 'thinking'} aria-label={state === 'listening' ? 'Stop listening' : 'Start voice command'} title="Voice command (V)"
        className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-full text-2xl transition-transform disabled:opacity-50 ${state === 'listening' ? 'animate-pulse bg-(--danger) text-white' : 'bg-(--accent) text-(--on-accent) hover:-translate-y-0.5'}`}>
        {state === 'listening' ? '■' : '🎙'}
      </button>
      <form className="flex min-w-0 flex-1 gap-2" onSubmit={(e) => { e.preventDefault(); void send(text); }}>
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Press the mic (or V) and say: I finished my intro to ML assignment this morning"
          className="ml-input min-w-0 flex-1" />
        <button disabled={state !== 'idle' || !text.trim()} className="ml-btn ml-btn-ghost text-sm">Send</button>
      </form>
      <p className="w-full text-sm ml-muted" aria-live="polite">{state === 'listening' ? 'Listening… press again to finish.' : state === 'thinking' ? 'Rethinking your week…' : reply}</p>
    </div>
  );
}
