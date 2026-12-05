'use client';
// Owner: A.
import Link from 'next/link';
import { useActionState } from 'react';
import { importGcalAction, type GcalState } from './actions';

export function GcalButton() {
  const [state, action, pending] = useActionState<GcalState>(importGcalAction, null);
  return (
    <form action={action} className="space-y-2">
      <button disabled={pending} className="ml-btn ml-btn-primary text-sm">
        {pending ? 'Importing…' : 'Import Google Calendar'}
      </button>
      {state && (
        <p data-testid="gcal-result" className={`text-sm ${state.ok ? 'text-(--accent)' : 'text-(--danger)'}`}>
          {state.message} {state.ok ? <Link className="ml-link" href="/week">See them on Week</Link> : <Link className="ml-link" href="/login">Go to sign-in</Link>}
        </p>
      )}
    </form>
  );
}
