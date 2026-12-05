'use client';
// Owner: A.
import Link from 'next/link';
import { useActionState } from 'react';
import { importGcalAction, type GcalState } from './actions';

export function GcalButton() {
  const [state, action, pending] = useActionState<GcalState>(importGcalAction, null);
  return (
    <form action={action} className="space-y-2">
      <button disabled={pending} className="rounded border bg-black px-3 py-1 text-sm text-white disabled:opacity-50">
        {pending ? 'Importing…' : 'Import Google Calendar'}
      </button>
      {state && (
        <p data-testid="gcal-result" className={`text-sm ${state.ok ? 'text-emerald-700' : 'text-rose-700'}`}>
          {state.message} {state.ok ? <Link className="underline" href="/week">See them on Week</Link> : <Link className="underline" href="/login">Go to sign-in</Link>}
        </p>
      )}
    </form>
  );
}
