// New, standalone page. Does not touch any existing route, layout, or shared component.
import Link from 'next/link';
import { rankGigs } from '@/modules/earn/gigs';

export const dynamic = 'force-dynamic';

export default function EarnPage() {
  const { gigs, freeMinutes, load } = rankGigs();
  return (
    <section>
      <h1 className="text-2xl font-semibold">Earn in your free time</h1>
      <p className="mt-2 max-w-2xl text-sm opacity-80">
        Real, paid, one-time or flexible gigs: research-study participation, data annotation,
        peer tutoring. Nothing here runs automatically and nothing uses your computer in the
        background &mdash; each one is a page you open and apply to yourself, on your own terms.
      </p>
      <p className="mt-3 text-sm">
        You have about <b>{Math.round(freeMinutes)} free minutes</b> today
        (weekly load: {load.status}).
      </p>

      <ul className="mt-6 grid gap-4 sm:grid-cols-2">
        {gigs.map((g) => (
          <li key={g.id} className={`rounded-xl border p-4 ${g.fits ? 'border-emerald-400/60' : 'border-current/15'}`}>
            <div className="flex items-start justify-between gap-2">
              <h2 className="font-semibold">{g.title}</h2>
              {g.fits && <span className="shrink-0 rounded-full bg-emerald-500/15 px-2 py-0.5 text-xs text-emerald-700 dark:text-emerald-300">Fits today</span>}
            </div>
            <p className="mt-1 text-sm opacity-75">{g.org}</p>
            <p className="mt-2 text-sm">
              <b>{g.payRate}</b> &middot; ~{g.estMinutes} min
            </p>
            <p className="mt-2 text-sm opacity-80">{g.note}</p>
            <div className="mt-3 flex flex-wrap gap-1">
              {g.tags.map((t) => (
                <span key={t} className="rounded-full border border-current/20 px-2 py-0.5 text-xs opacity-70">{t}</span>
              ))}
            </div>
            <a href={g.url} target="_blank" rel="noreferrer" className="mt-3 inline-block rounded-md bg-sky-700 px-3 py-1.5 text-sm font-medium text-white">
              Open &amp; apply yourself &rarr;
            </a>
          </li>
        ))}
      </ul>

      <p className="mt-6 text-xs opacity-60">
        These are external, independent opportunities. The app never applies on your behalf,
        never runs anything on your device, and never touches your wallet or accounts.
        <Link href="/today" className="ml-1 underline">Back to Today</Link>
      </p>
    </section>
  );
}
