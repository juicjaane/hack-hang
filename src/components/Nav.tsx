'use client';
import Link from 'next/link';

const LINKS = [['/today', 'Today'], ['/week', 'Week'], ['/tracker', 'Tracker'], ['/research', 'Research'], ['/ta', 'TA'], ['/community', 'Community'], ['/profile', 'Profile'], ['/connections', 'Connections'], ['/login', 'Sign in']];

export function Nav() {
  const reset = async (mode: 'full' | 'pre_onboarding') => {
    await fetch('/api/demo/reset', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ mode }) });
    window.location.href = mode === 'full' ? '/today' : '/onboarding';
  };
  return (
    <nav className="flex flex-wrap items-center gap-4 border-b px-6 py-3 text-sm">
      <span className="font-semibold">AI Life Copilot</span>
      {LINKS.map(([href, label]) => <Link key={href} href={href} className="hover:underline">{label}</Link>)}
      <span className="ml-auto flex gap-2">
        <button onClick={() => reset('full')} className="rounded border px-2 py-1">Reset demo</button>
        <button onClick={() => reset('pre_onboarding')} className="rounded border px-2 py-1">Reset to onboarding</button>
      </span>
    </nav>
  );
}
