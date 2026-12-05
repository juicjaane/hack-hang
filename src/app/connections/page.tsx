// Owner: A.
import Link from 'next/link';
import { googleConfigured, googleSession } from '@/auth';
import { readStore } from '@/lib/store';
import { CanvasForm } from './CanvasForm';
import { GcalButton } from './GcalButton';

export const dynamic = 'force-dynamic';

export default async function Page() {
  const s = readStore();
  const canvas = s.tasks.filter((t) => t.source === 'canvas');
  const gcal = s.events.filter((e) => e.source === 'gcal');
  const configured = googleConfigured();
  const google = await googleSession();
  return (
    <section className="space-y-8">
      <header>
        <p className="ml-eyebrow">Sources</p>
        <h1 className="mt-1 text-3xl font-semibold">Connections</h1>
      </header>

      <div className="ml-card">
        <h2 className="font-medium">Google Calendar</h2>
        <p className="mb-3 mt-1 text-sm ml-muted">
          Read only. Timed events for Dec 7–13 become fixed blocks; re-importing replaces the earlier import.
          {gcal.length ? <span className="ml-mono"> {gcal.length} Google event{gcal.length === 1 ? '' : 's'} in your week.</span> : ''}
        </p>
        {!configured ? (
          <p className="text-sm ml-muted">Google sign-in is not set up on this server. The demo runs on Maya&apos;s data.</p>
        ) : google ? (
          <>
            <p className="mb-2 text-sm">Signed in{google.name ? ` as ${google.name}` : ''}.</p>
            <GcalButton />
          </>
        ) : (
          <Link href="/login" className="ml-btn ml-btn-ghost text-sm">Sign in with Google</Link>
        )}
      </div>

      <div className="ml-card">
        <h2 className="font-medium">Canvas</h2>
        <p className="mb-3 mt-1 text-sm ml-muted">
          Assignments due in the next 14 days become tasks. {s.connections.canvas ? `Last import: ${s.connections.canvas}.` : 'Not imported yet.'}
          {canvas.length ? <span className="ml-mono"> {canvas.length} Canvas task{canvas.length === 1 ? '' : 's'} in your plan.</span> : ''}
        </p>
        <CanvasForm />
      </div>
    </section>
  );
}
