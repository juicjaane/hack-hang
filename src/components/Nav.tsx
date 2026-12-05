'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const LINKS = [
  ['/today', 'Today'], ['/week', 'Week'], ['/tracker', 'Tracker'], ['/research', 'Research'],
  ['/ta', 'TA'], ['/community', 'Community'], ['/profile', 'Profile'], ['/connections', 'Connections'],
];

export function Nav() {
  const pathname = usePathname();
  const reset = async (mode: 'full' | 'pre_onboarding') => {
    await fetch('/api/demo/reset', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ mode }) });
    window.location.href = mode === 'full' ? '/today' : '/onboarding';
  };
  return (
    <header className="sticky top-0 z-50 border-b border-(--border) bg-black/60 backdrop-blur-xl backdrop-saturate-150">
      <nav className="mx-auto flex max-w-6xl flex-wrap items-center gap-5 px-6 py-3 text-sm">
        <Link href="/today" className="flex items-center gap-2 font-semibold tracking-tight">
          <svg width="20" height="20" viewBox="0 0 22 22" aria-hidden="true" className="shrink-0">
            <rect width="22" height="22" rx="6" fill="var(--accent)" />
            <path d="M6.5 16V6.5L11 12l4.5-5.5V16" fill="none" stroke="var(--on-accent)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          Margin
        </Link>
        {LINKS.map(([href, label]) => (
          <Link key={href} href={href} className={pathname === href ? 'font-medium text-foreground' : 'ml-muted hover:text-foreground'}>
            {label}
          </Link>
        ))}
        <span className="ml-auto flex items-center gap-2">
          <Link href="/login" className={`ml-btn ml-btn-ghost !px-3 !py-1.5 text-xs ${pathname === '/login' ? 'ml-chip-accent border-transparent' : ''}`}>
            Sign in
          </Link>
          <button onClick={() => reset('full')} className="ml-btn ml-btn-ghost !px-3 !py-1.5 text-xs">Reset demo</button>
          <button onClick={() => reset('pre_onboarding')} className="ml-btn ml-btn-primary !px-3 !py-1.5 text-xs">Reset to onboarding</button>
        </span>
      </nav>
    </header>
  );
}
