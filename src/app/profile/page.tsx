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
      <p className="ml-eyebrow">Your profile</p>
      <h1 className="mt-1 text-3xl font-semibold">How I see you</h1>
      <p className="mt-2 text-sm ml-muted">What you told me, and what I&apos;ve picked up. I plan your week around these.</p>

      <div className="ml-card mt-6">
        {facts.length === 0 ? (
          <p className="text-sm ml-muted">Nothing yet. <Link href="/onboarding" className="ml-link">Answer four questions</Link> to fill this in.</p>
        ) : (
          <ul className="divide-y divide-(--border)">
            {facts.map((f) => (
              <li key={f.key} className="flex items-center justify-between gap-3 py-3">
                <span className="flex items-center gap-3"><span aria-hidden>{ICON[f.key] ?? '•'}</span><span className="font-medium">{f.label}</span></span>
                <span className={f.source === 'stated' ? 'ml-chip ml-chip-accent' : 'ml-chip'}>{f.source}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {stated.length > 0 && (
        <dl className="mt-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
          <div className="ml-card p-3"><dt className="ml-eyebrow">Day</dt><dd className="ml-mono mt-1">{t12(profile.wake)} – {t12(profile.sleep)}</dd></div>
          <div className="ml-card p-3"><dt className="ml-eyebrow">Deep work</dt><dd className="mt-1">{profile.deepWork.place}</dd></div>
          <div className="ml-card p-3"><dt className="ml-eyebrow">Gym days</dt><dd className="ml-mono mt-1">{Object.keys(profile.gym).length} / week</dd></div>
          <div className="ml-card p-3"><dt className="ml-eyebrow">Food</dt><dd className="ml-mono mt-1">${profile.foodBudget}/wk</dd></div>
        </dl>
      )}

      <p className="mt-6 text-sm"><Link href="/onboarding" className="ml-link">Redo onboarding</Link></p>
    </section>
  );
}
