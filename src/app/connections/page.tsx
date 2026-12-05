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
    <section className="space-y-6">
      <h1 className="text-2xl font-semibold">Connections</h1>

      <div className="rounded-lg border p-4">
        <h2 className="font-medium">Google Calendar</h2>
        <p className="mb-3 text-sm text-gray-500">
          Read only. Timed events for Dec 7–13 become fixed blocks; re-importing replaces the earlier import.
          {gcal.length ? ` ${gcal.length} Google event${gcal.length === 1 ? '' : 's'} in your week.` : ''}
        </p>
        {!configured ? (
          <p className="text-sm text-gray-600">Google sign-in is not set up on this server. The demo runs on Maya&apos;s data.</p>
        ) : google ? (
          <>
            <p className="mb-2 text-sm">Signed in{google.name ? ` as ${google.name}` : ''}.</p>
            <GcalButton />
          </>
        ) : (
          <Link href="/login" className="inline-block rounded border px-3 py-1 text-sm">Sign in with Google</Link>
        )}
      </div>

      <div className="rounded-lg border p-4">
        <h2 className="font-medium">Canvas</h2>
        <p className="mb-3 text-sm text-gray-500">
          Assignments due in the next 14 days become tasks. {s.connections.canvas ? `Last import: ${s.connections.canvas}.` : 'Not imported yet.'}
          {canvas.length ? ` ${canvas.length} Canvas task${canvas.length === 1 ? '' : 's'} in your plan.` : ''}
        </p>
        <CanvasForm />
      </div>
    </section>
  );
}
