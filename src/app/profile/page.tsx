// Owner: A. "How I see you": profile facts, each marked stated or learned.
import Link from 'next/link';
import { readStore } from '@/lib/store';

export const dynamic = 'force-dynamic';

const ICON: Record<string, string> = { chronotype: '🌙', deep_work: '🧠', gym: '🏋️', cuisine: '🍜', food_budget: '💵', submit_time: '⏰' };

function t12(t: string) {
  const [h, m] = t.split(':').map(Number);
  return `${h % 12 === 0 ? 12 : h % 12}${m ? `:${String(m).padStart(2, '0')}` : ''}${h >= 12 ? 'pm' : 'am'}`;
}

export default function Page() {
  const { facts, profile } = readStore();
  const stated = facts.filter((f) => f.source === 'stated');
  return (
    <section className="mx-auto max-w-2xl">
      <h1 className="text-2xl font-semibold">How I see you</h1>
      <p className="mt-1 text-sm text-gray-500">What you told me, and what I&apos;ve picked up. I plan your week around these.</p>

      <div className="mt-6 rounded-xl border bg-white/50 p-5 shadow-sm dark:bg-white/5">
        {facts.length === 0 ? (
          <p className="text-sm text-gray-500">Nothing yet. <Link href="/onboarding" className="text-blue-600 underline">Answer four questions</Link> to fill this in.</p>
        ) : (
          <ul className="divide-y">
            {facts.map((f) => (
              <li key={f.key} className="flex items-center justify-between gap-3 py-3">
                <span className="flex items-center gap-3"><span aria-hidden>{ICON[f.key] ?? '•'}</span><span className="font-medium">{f.label}</span></span>
                <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs ${f.source === 'stated' ? 'bg-blue-100 text-blue-800' : 'bg-purple-100 text-purple-800'}`}>{f.source}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {stated.length > 0 && (
        <dl className="mt-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
          <div className="rounded-lg border p-3"><dt className="text-xs text-gray-500">Day</dt><dd>{t12(profile.wake)} – {t12(profile.sleep)}</dd></div>
          <div className="rounded-lg border p-3"><dt className="text-xs text-gray-500">Deep work</dt><dd>{profile.deepWork.place}</dd></div>
          <div className="rounded-lg border p-3"><dt className="text-xs text-gray-500">Gym days</dt><dd>{Object.keys(profile.gym).length} / week</dd></div>
          <div className="rounded-lg border p-3"><dt className="text-xs text-gray-500">Food</dt><dd>${profile.foodBudget}/wk</dd></div>
        </dl>
      )}

      <p className="mt-6 text-sm"><Link href="/onboarding" className="text-blue-600 underline">Redo onboarding</Link></p>
    </section>
  );
}
