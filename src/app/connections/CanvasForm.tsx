'use client';
// Owner: A.
import Link from 'next/link';
import { useActionState } from 'react';
import { importCanvasAction, type CanvasState } from './actions';

export function CanvasForm() {
  const [state, action, pending] = useActionState<CanvasState, FormData>(importCanvasAction, null);
  return (
    <form action={action} className="space-y-2">
      <label className="block text-sm" htmlFor="canvas-url">Canvas calendar feed (ICS) URL</label>
      <div className="flex gap-2">
        <input id="canvas-url" name="url" type="url" required autoComplete="off" placeholder="https://canvas.cmu.edu/feeds/calendars/user_....ics"
          className="min-w-0 flex-1 rounded border px-2 py-1 text-sm" />
        <button disabled={pending} className="rounded border bg-black px-3 py-1 text-sm text-white disabled:opacity-50">
          {pending ? 'Importing… (can take up to 45 s)' : 'Import Canvas'}
        </button>
      </div>
      <p className="text-xs text-gray-500">Your feed URL is private: it is used once to fetch assignments and is never stored.</p>
      {state && (
        <p data-testid="canvas-result" className={`text-sm ${state.ok ? 'text-emerald-700' : 'text-rose-700'}`}>
          {state.message}{' '}
          {state.rebalanceId && <Link className="underline" href={`/week?rebalance=${state.rebalanceId}`}>Review the rebalanced week</Link>}
          {state.ok && !state.rebalanceId && state.count ? <Link className="underline" href="/today">See Today</Link> : null}
        </p>
      )}
    </form>
  );
}
