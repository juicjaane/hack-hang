// Owner: A.
import { redirect } from 'next/navigation';
import { at } from '@/fixtures/maya';
import { readStore } from '@/lib/store';
import { upsertFromSource } from '@/seams/ingest';
import { ScreenshotTracker } from './screenshot-tracker';

export const dynamic = 'force-dynamic';

async function simulate() {
  'use server';
  const { rebalanceId } = await upsertFromSource([
    { externalId: 'janestreet_oa', title: 'Jane Street OA', domain: 'recruiting', dueAt: at(10, '23:59'), estMinutes: 90, priority: 5, source: 'screenshot' },
    { externalId: 'janestreet_oa_prep', title: 'Jane Street OA prep', domain: 'recruiting', dueAt: at(10, '19:00'), estMinutes: 60, priority: 4, source: 'screenshot' },
  ]);
  redirect(rebalanceId ? `/week?rebalance=${rebalanceId}` : '/week');
}

export default function Page() {
  const { applications } = readStore();
  return (
    <section>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="ml-eyebrow">Applications</p>
          <h1 className="mt-1 text-3xl font-semibold">Tracker</h1>
        </div>
        <form action={simulate}>
          <button className="ml-btn ml-btn-ghost text-sm">Simulate OA</button>
        </form>
      </div>
      <ScreenshotTracker initialApplications={applications} />
    </section>
  );
}
