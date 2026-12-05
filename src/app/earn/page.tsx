// New, standalone page. Does not touch any existing route, layout, or shared component.
import Link from 'next/link';
import { rankOpportunities, type Gig, type Study } from '@/modules/earn/gigs';

export const dynamic = 'force-dynamic';

function StudyCard({ item: s, fits }: { item: Study; fits: boolean }) {
  return (
    <li className={`rounded-xl border p-4 ${fits ? 'border-emerald-400/60' : 'border-current/15'}`}>
      <div className="flex items-start justify-between gap-2">
        <h3 className="font-semibold">{s.title}</h3>
        {fits && <span className="shrink-0 rounded-full bg-emerald-500/15 px-2 py-0.5 text-xs text-emerald-700 dark:text-emerald-300">Fits today</span>}
      </div>
      <p className="mt-1 text-sm opacity-75">{s.researcher}</p>
      <p className="mt-2 text-sm">
        <b>{s.compensation}</b> &middot; ~{s.estMinutes} min &middot; {s.mode}
        {s.location ? ` (${s.location})` : ''}
      </p>
      <p className="mt-2 text-sm opacity-80">{s.availability}</p>
      <p className="mt-1 text-xs opacity-60">Eligibility: {s.eligibility.join(', ')}</p>
      <div className="mt-3 flex flex-wrap gap-1">
        {s.tags.map((t) => (
          <span key={t} className="rounded-full border border-current/20 px-2 py-0.5 text-xs opacity-70">{t}</span>
        ))}
      </div>
      <a href={s.signupUrl} target="_blank" rel="noreferrer" className="mt-3 inline-block rounded-md bg-sky-700 px-3 py-1.5 text-sm font-medium text-white">
        Sign up yourself &rarr;
      </a>
    </li>
  );
}

function GigCard({ item: g, fits }: { item: Gig; fits: boolean }) {
  return (
    <li className={`rounded-lg border p-3 text-sm ${fits ? 'border-emerald-400/60' : 'border-current/15'}`}>
      <div className="flex items-start justify-between gap-2">
        <h3 className="font-medium">{g.title}</h3>
        {fits && <span className="shrink-0 rounded-full bg-emerald-500/15 px-2 py-0.5 text-xs text-emerald-700 dark:text-emerald-300">Fits today</span>}
      </div>
      <p className="mt-1 opacity-75">{g.org}</p>
      <p className="mt-1"><b>{g.payRate}</b> &middot; ~{g.estMinutes} min</p>
      <a href={g.url} target="_blank" rel="noreferrer" className="mt-2 inline-block text-sky-700 underline dark:text-sky-400">
        Open &amp; apply yourself &rarr;
      </a>
    </li>
  );
}

export default function EarnPage() {
  const { studies, gigs, freeMinutes, load } = rankOpportunities();
  return (
    <section>
      <h1 className="text-2xl font-semibold">Research studies &amp; paid opportunities</h1>
      <p className="mt-2 max-w-2xl text-sm opacity-80">
        Real studies, surveys, and experiments that CMU researchers, labs, and students post
        for other students to take part in &mdash; the kind of thing a department&apos;s research pool
        collects, matched to the free time you actually have. Nothing here runs automatically:
        each listing is a page you open and sign up for yourself, on your own terms.
      </p>
      <p className="mt-3 text-sm">
        You have about <b>{Math.round(freeMinutes)} free minutes</b> today
        (weekly load: {load.status}).
      </p>

      <h2 className="mt-8 text-lg font-semibold">Studies &amp; surveys</h2>
      <ul className="mt-3 grid gap-4 sm:grid-cols-2">
        {studies.map(({ item, fits }) => (
          <StudyCard key={item.id} item={item} fits={fits} />
        ))}
      </ul>

      <h2 className="mt-10 text-lg font-semibold">Other flexible paid work</h2>
      <ul className="mt-3 grid gap-3 sm:grid-cols-2">
        {gigs.map(({ item, fits }) => (
          <GigCard key={item.id} item={item} fits={fits} />
        ))}
      </ul>

      <p className="mt-8 text-xs opacity-60">
        These are external, independent opportunities &mdash; check each one&apos;s own eligibility
        and IRB approval before signing up. The app never applies or signs up on your behalf,
        never runs anything on your device, and never touches your wallet or accounts.
        Running a study and want it listed here? Open an issue on the project&apos;s GitHub repo.
        <Link href="/today" className="ml-1 underline">Back to Today</Link>
      </p>
    </section>
  );
}
