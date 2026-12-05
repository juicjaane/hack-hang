'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import type { Application } from '@/lib/types';
import type { ScreenshotUpdate } from '@/modules/a/screenshot';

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

  async function upload(file: File) {
    if (busy || status.kind === 'ready') return;
    setStatus({ kind: 'extracting' });
    try {
      const form = new FormData();
      form.set('file', file);
      const response = await fetch('/api/a/screenshot', {
        method: 'POST',
        body: form,
        headers: { Accept: 'application/x-ndjson' },
      });
      if (!response.ok) {
        const { error } = await response.json();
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
        className="mt-5 rounded-xl border border-dashed border-sky-500/60 bg-sky-500/5 px-5 py-6"
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => {
          event.preventDefault();
          const file = event.dataTransfer.files[0];
          if (file) void upload(file);
        }}
      >
        <h2 className="font-semibold">Add an online assessment</h2>
        <p className="mt-1 text-sm opacity-75">Drop a screenshot of the invitation or choose an image.</p>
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
            <span className="cursor-pointer rounded-md bg-sky-700 px-3 py-2 font-medium text-white peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-disabled:cursor-wait peer-disabled:opacity-60">
              Choose screenshot
            </span>
          </label>
          <a className="underline underline-offset-4" href="/demo/jane-street-oa.png" download>Download demo screenshot</a>
        </div>
        {status.kind !== 'idle' && (
          <div className="mt-4 flex items-center gap-2 text-sm" role="status">
            {busy && <span aria-hidden="true" className="size-3 rounded-full border-2 border-current border-r-transparent motion-safe:animate-spin" />}
            {status.kind === 'extracting' && 'Reading screenshot…'}
            {status.kind === 'rebalancing' && `${status.company} added to OA. Rebalancing your week…`}
            {status.kind === 'ready' && <Link className="underline" href={status.href}>Opening your proposed rebalance…</Link>}
            {status.kind === 'complete' && (status.href
              ? <Link className="underline" href={status.href}>Open the latest proposed rebalance</Link>
              : 'No proposed rebalance. Use Reset demo to try again.')}
            {status.kind === 'error' && status.message}
          </div>
        )}
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {COLUMNS.map(({ stage, label }) => {
          const cards = applications.filter((application) => application.stage === stage);
          return (
            <section
              key={stage}
              aria-label={label}
              className={stage === 'oa'
                ? 'rounded-xl border border-sky-500/60 bg-sky-500/5 p-3'
                : 'rounded-xl border border-current/15 p-3'}
            >
              <h2 className="mb-3 text-sm font-semibold">{label}</h2>
              <ul className="space-y-2">
                {cards.map((application) => (
                  <li key={application.id} className="rounded-lg border border-current/15 bg-background p-3">
                    <p className="font-semibold">{application.company}</p>
                    <p className="mt-1 text-sm opacity-75">{application.role}</p>
                    {application.deadline && (
                      <time className="mt-2 block text-xs font-medium" dateTime={application.deadline}>
                        Due {deadlineFormat.format(new Date(application.deadline))}
                      </time>
                    )}
                  </li>
                ))}
              </ul>
              {cards.length === 0 && <p className="text-sm opacity-60">No applications</p>}
            </section>
          );
        })}
      </div>
    </>
  );
}
