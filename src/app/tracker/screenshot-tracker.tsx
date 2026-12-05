'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import type { Application } from '@/lib/types';
import type { Draft } from '@/modules/a/ocr';
import type { ScreenshotResult, ScreenshotUpdate } from '@/modules/a/screenshot';

const COLUMNS: { stage: Application['stage']; label: string }[] = [
  { stage: 'saved', label: 'Saved' },
  { stage: 'applied', label: 'Applied' },
  { stage: 'oa', label: 'OA' },
  { stage: 'interview', label: 'Interview' },
  { stage: 'offer', label: 'Offer' },
  { stage: 'rejected', label: 'Rejected' },
];

const deadlineFormat = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/New_York',
  weekday: 'short',
  month: 'short',
  day: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
  timeZoneName: 'short',
});

type UploadStatus =
  | { kind: 'idle' }
  | { kind: 'extracting' }
  | { kind: 'rebalancing'; company: string }
  | { kind: 'ready'; href: string }
  | { kind: 'complete'; href: string | null }
  | { kind: 'error'; message: string };

export function ScreenshotTracker({ initialApplications }: { initialApplications: Application[] }) {
  const router = useRouter();
  const [applications, setApplications] = useState(initialApplications);
  const [status, setStatus] = useState<UploadStatus>({ kind: 'idle' });
  const busy = status.kind === 'extracting' || status.kind === 'rebalancing';

  useEffect(() => {
    if (status.kind !== 'ready') return;
    // Keep the saved card visible even when the rebalance finishes immediately.
    const timer = window.setTimeout(() => router.push(status.href), 1000);
    return () => window.clearTimeout(timer);
  }, [router, status]);

  const [draft, setDraft] = useState<Draft | null>(null);

  async function confirm(form: FormData) {
    const due = String(form.get('deadline') ?? '');
    setStatus({ kind: 'extracting' });
    try {
      const response = await fetch('/api/a/screenshot', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ company: form.get('company'), role: form.get('role'), stage: form.get('stage'), deadline: due ? `${due}:00-05:00` : null }),
      });
      const result = await response.json();
      if (!response.ok) { setStatus({ kind: 'error', message: result.error ?? 'Could not add it.' }); return; }
      const { application, rebalanceId, rebalanceHref } = result as ScreenshotResult;
      setApplications((previous) => [...previous.filter((entry) => entry.id !== application.id), application]);
      setDraft(null);
      setStatus(rebalanceId && rebalanceHref ? { kind: 'ready', href: rebalanceHref } : { kind: 'complete', href: rebalanceHref });
    } catch {
      setStatus({ kind: 'error', message: 'Could not add it. Try again.' });
    }
  }

  async function upload(file: File) {
    if (busy || status.kind === 'ready') return;
    setStatus({ kind: 'extracting' });
    setDraft(null);
    try {
      const form = new FormData();
      form.set('file', file);
      const response = await fetch('/api/a/screenshot', {
        method: 'POST',
        body: form,
        headers: { Accept: 'application/x-ndjson' },
      });
      if (!response.ok) {
        const { error, draft: guess } = await response.json();
        if (guess) setDraft(guess);
        setStatus({ kind: 'error', message: error ?? 'Upload failed. Try again.' });
        return;
      }
      if (!response.body) throw new Error('Missing upload response');

      const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
      let pending = '';
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        const lines = (pending + value).split('\n');
        pending = lines.pop() ?? '';
        for (const line of lines) {
          const update = JSON.parse(line) as ScreenshotUpdate;
          if (update.type === 'application') {
            const { application } = update;
            setApplications((previous) => [...previous.filter((entry) => entry.id !== application.id), application]);
            setStatus({ kind: 'rebalancing', company: application.company });
          } else {
            const { rebalanceId, rebalanceHref } = update.result;
            setStatus(rebalanceId && rebalanceHref
              ? { kind: 'ready', href: rebalanceHref }
              : { kind: 'complete', href: rebalanceHref });
            return;
          }
        }
      }
      throw new Error('Missing rebalance result');
    } catch {
      setStatus({ kind: 'error', message: 'Could not finish the upload. Try again.' });
    }
  }

  return (
    <>
      <div
        className="ml-card ml-card-accent mt-5 border-dashed"
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => {
          event.preventDefault();
          const file = event.dataTransfer.files[0];
          if (file) void upload(file);
        }}
      >
        <h2 className="font-semibold">Add an online assessment</h2>
        <p className="mt-1 text-sm ml-muted">Drop a screenshot of any job post, confirmation or invitation, or add it by hand.</p>
        <div className="mt-4 flex flex-wrap items-center gap-4 text-sm">
          <label className="inline-flex">
            <input
              className="peer sr-only"
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              disabled={busy || status.kind === 'ready'}
              onChange={(event) => {
                const file = event.currentTarget.files?.[0];
                event.currentTarget.value = '';
                if (file) void upload(file);
              }}
            />
            <span className="ml-btn ml-btn-primary cursor-pointer peer-disabled:cursor-wait peer-disabled:opacity-60">
              Choose screenshot
            </span>
          </label>
          <button type="button" className="ml-link" onClick={() => { setStatus({ kind: 'idle' }); setDraft({ company: '', role: '', stage: 'applied', deadline: null }); }}>Add manually</button>
          <a className="ml-link" href="/demo/jane-street-oa.png" download>Download demo screenshot</a>
        </div>
        {status.kind !== 'idle' && (
          <div className="mt-4 flex items-center gap-2 text-sm" role="status">
            {busy && <span aria-hidden="true" className="size-3 rounded-full border-2 border-current border-r-transparent motion-safe:animate-spin" />}
            {status.kind === 'extracting' && 'Reading screenshot…'}
            {status.kind === 'rebalancing' && `${status.company} added to OA. Rebalancing your week…`}
            {status.kind === 'ready' && <Link className="ml-link" href={status.href}>Opening your proposed rebalance…</Link>}
            {status.kind === 'complete' && (status.href
              ? <Link className="ml-link" href={status.href}>Added. Open the latest proposed rebalance</Link>
              : 'Added to your tracker. Nothing in your week needed to change.')}
            {status.kind === 'error' && <span className="text-(--danger)">{status.message}</span>}
          </div>
        )}
        {draft && (
          <form key={JSON.stringify(draft)} action={confirm} className="mt-4 grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-5">
            <label>Company<input name="company" required defaultValue={draft.company} className="ml-input mt-1" /></label>
            <label>Role<input name="role" required defaultValue={draft.role} className="ml-input mt-1" /></label>
            <label>Stage<select name="stage" defaultValue={draft.stage} className="ml-input mt-1">{COLUMNS.map((c) => <option key={c.stage} value={c.stage}>{c.label}</option>)}</select></label>
            <label>Deadline (Eastern, optional)<input name="deadline" type="datetime-local" defaultValue={draft.deadline?.slice(0, 16) ?? ''} className="ml-input mt-1" /></label>
            <button disabled={busy} className="ml-btn ml-btn-primary self-end">Add to tracker</button>
          </form>
        )}
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {COLUMNS.map(({ stage, label }) => {
          const cards = applications.filter((application) => application.stage === stage);
          return (
            <section
              key={stage}
              aria-label={label}
              className={stage === 'oa' ? 'ml-card ml-card-accent p-3' : 'ml-card p-3'}
            >
              <h2 className="ml-eyebrow mb-3">{label}</h2>
              <ul className="space-y-2">
                {cards.map((application) => (
                  <li key={application.id} className="rounded-xl border border-(--border) bg-(--surface-raise) p-3">
                    <p className="font-semibold">{application.company}</p>
                    <p className="mt-1 text-sm ml-muted">{application.role}</p>
                    {application.deadline && (
                      <time className="ml-mono mt-2 block text-xs font-medium" dateTime={application.deadline}>
                        Due {deadlineFormat.format(new Date(application.deadline))}
                      </time>
                    )}
                  </li>
                ))}
              </ul>
              {cards.length === 0 && <p className="text-sm ml-muted">No applications</p>}
            </section>
          );
        })}
      </div>
    </>
  );
}
