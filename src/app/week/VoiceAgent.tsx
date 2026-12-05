'use client';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';

// Fallback-only: the browser's built-in speech recognition (Chrome, Safari). Used when
// Gemini transcription isn't configured, or fails for any reason. Not in TS's DOM types.
interface Recognition {
  lang: string; interimResults: boolean; start(): void; stop(): void;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
}

type VoiceState = 'idle' | 'listening' | 'transcribing' | 'thinking';

export function VoiceAgent() {
  const router = useRouter();
  const rec = useRef<Recognition | null>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const [state, setState] = useState<VoiceState>('idle');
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

  /** Original path: the browser's own speech engine. Kept as the automatic fallback. */
  const startBrowserRecognition = useCallback(() => {
    const w = window as unknown as { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };
    const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!Ctor) { setReply('Voice input needs Chrome or Safari. Type your command instead.'); setState('idle'); return; }
    const r = new Ctor();
    let heard = '', failed = false;
    r.lang = 'en-US'; r.interimResults = true;
    r.onresult = (e) => { heard = Array.from(e.results, (x) => x[0].transcript).join(' '); setText(heard); };
    r.onerror = (e) => { failed = true; setReply(e.error === 'not-allowed' ? 'Allow microphone access, then try again.' : `Couldn't hear you (${e.error}). You can type instead.`); };
    r.onend = () => { rec.current = null; if (failed) setState('idle'); else void send(heard); };
    rec.current = r;
    setText(''); setState('listening');
    r.start();
  }, [send]);

  /** Preferred path: record audio, send it to Gemini for transcription. Falls back to the
   * browser engine above if the mic API isn't available, recording fails, or Gemini doesn't
   * return a usable transcript (e.g. GEMINI_API_KEY isn't set). */
  const startGeminiRecording = useCallback(async () => {
    if (typeof MediaRecorder === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      startBrowserRecognition();
      return;
    }
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      setReply('Allow microphone access, then try again.');
      setState('idle');
      return;
    }
    const mimeType = ['audio/webm', 'audio/mp4', 'audio/ogg'].find((t) => MediaRecorder.isTypeSupported(t)) ?? '';
    const mr = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
    const chunks: Blob[] = [];
    mr.ondataavailable = (e) => { if (e.data.size > 0) chunks.push(e.data); };
    mr.onstop = async () => {
      stream.getTracks().forEach((t) => t.stop());
      recorder.current = null;
      setState('transcribing');
      try {
        const blob = new Blob(chunks, { type: mr.mimeType || 'audio/webm' });
        const form = new FormData();
        form.set('audio', blob, 'command.webm');
        const res = await fetch('/api/b/voice/transcribe', { method: 'POST', body: form });
        const out = await res.json().catch(() => null);
        if (res.ok && out?.live && out.transcript?.trim()) {
          setText(out.transcript);
          void send(out.transcript);
          return;
        }
      } catch {
        // fall through to the browser fallback below
      }
      // No key, Gemini failed, or an empty transcript: fall back so the feature still works.
      startBrowserRecognition();
    };
    recorder.current = mr;
    setText(''); setReply(''); setState('listening');
    mr.start();
  }, [send, startBrowserRecognition]);

  const toggle = useCallback(() => {
    if (recorder.current) { recorder.current.stop(); return; }
    if (rec.current) { rec.current.stop(); return; }
    void startGeminiRecording();
  }, [startGeminiRecording]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== 'v' || e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      toggle();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [toggle]);

  const STATUS: Record<VoiceState, string> = {
    idle: reply, listening: 'Listening… press again to finish.',
    transcribing: 'Transcribing…', thinking: 'Rethinking your week…',
  };

  return (
    <div className="ml-card mt-4 flex flex-wrap items-center gap-3">
      <button onClick={toggle} disabled={state === 'transcribing' || state === 'thinking'} aria-label={state === 'listening' ? 'Stop listening' : 'Start voice command'} title="Voice command (V)"
        className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-full text-2xl transition-transform disabled:opacity-50 ${state === 'listening' ? 'animate-pulse bg-(--danger) text-white' : 'bg-(--accent) text-(--on-accent) hover:-translate-y-0.5'}`}>
        {state === 'listening' ? '■' : '🎙'}
      </button>
      <form className="flex min-w-0 flex-1 gap-2" onSubmit={(e) => { e.preventDefault(); void send(text); }}>
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Press the mic (or V) and say: I finished my intro to ML assignment this morning"
          className="ml-input min-w-0 flex-1" />
        <button disabled={state !== 'idle' || !text.trim()} className="ml-btn ml-btn-ghost text-sm">Send</button>
      </form>
      <p className="w-full text-sm ml-muted" aria-live="polite">{STATUS[state]}</p>
    </div>
  );
}
