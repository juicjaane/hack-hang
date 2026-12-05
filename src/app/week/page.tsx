// Owner: B.
import { readStore } from '@/lib/store';
import { VoiceAgent } from './VoiceAgent';
import { WeekView } from './WeekView';
export const dynamic = 'force-dynamic';

export default async function Page({ searchParams }: { searchParams: Promise<{ rebalance?: string }> }) {
  const { rebalance } = await searchParams;
  const s = readStore();
  const r = s.rebalances.find((x) => x.id === rebalance) ?? null;
  return (
    <>
      <VoiceAgent />
      <div className="mt-4"><WeekView key={r ? `${r.id}-${r.status}-${r.changes.length}` : 'week'} events={s.events} rebalance={r} /></div>
    </>
  );
}
