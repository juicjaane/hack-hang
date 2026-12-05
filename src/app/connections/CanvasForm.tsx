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
          className="ml-input min-w-0 flex-1" />
        <button disabled={pending} className="ml-btn ml-btn-primary shrink-0 text-sm">
          {pending ? 'Importing… (can take up to 45 s)' : 'Import Canvas'}
        </button>
      </div>
      <p className="text-xs ml-muted">Your feed URL is private: it is used once to fetch assignments and is never stored.</p>
      {state && (
        <p data-testid="canvas-result" className={`text-sm ${state.ok ? 'text-(--accent)' : 'text-(--danger)'}`}>
          {state.message}{' '}
          {state.rebalanceId && <Link className="ml-link" href={`/week?rebalance=${state.rebalanceId}`}>Review the rebalanced week</Link>}
          {state.ok && !state.rebalanceId && state.count ? <Link className="ml-link" href="/today">See Today</Link> : null}
        </p>
      )}
    </form>
  );
}
