// Owner: B. Stub page.
import { readStore } from '@/lib/store';
export const dynamic = 'force-dynamic';

export default async function Page({ searchParams }: { searchParams: Promise<{ rebalance?: string }> }) {
  const { rebalance } = await searchParams;
  const s = readStore();
  const r = s.rebalances.find((x) => x.id === rebalance);
  return (
    <section>
      <h1 className="text-2xl font-semibold">Week</h1>
      {r && <ul className="mt-4 list-disc pl-5">{r.changes.map((c) => <li key={c.id}><b>{c.title}</b>: {c.reason}</li>)}</ul>}
      <ul className="mt-4 text-sm">{[...s.events].sort((a, b) => a.start.localeCompare(b.start)).map((e) => <li key={e.id}>{e.start.slice(5, 16).replace('T', ' ')} {e.title}</li>)}</ul>
    </section>
  );
}
