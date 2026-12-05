// Owner: A. Stub page.
import { redirect } from 'next/navigation';
import { at } from '@/fixtures/maya';
import { readStore } from '@/lib/store';
import { upsertFromSource } from '@/seams/ingest';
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
  const s = readStore();
  return (
    <section>
      <h1 className="text-2xl font-semibold">Tracker</h1>
      <ul className="mt-4 list-disc pl-5">{s.applications.map((a) => <li key={a.id}>{a.company}: {a.stage}</li>)}</ul>
      <form action={simulate}><button className="mt-4 rounded border px-3 py-1">Simulate OA</button></form>
    </section>
  );
}
