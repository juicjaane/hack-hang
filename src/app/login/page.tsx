// Owner: A. "Continue as Maya" never touches auth(), so it works with no Google env.
import Link from 'next/link';
import { googleConfigured, googleSession, signIn, signOut } from '@/auth';

export const dynamic = 'force-dynamic';

export default async function Page() {
  const configured = googleConfigured();
  const google = await googleSession();

  async function google_in() {
    'use server';
    await signIn('google', { redirectTo: '/connections' });
  }
  async function google_out() {
    'use server';
    await signOut({ redirectTo: '/login' });
  }

  return (
    <section className="mx-auto max-w-sm space-y-4 pt-8">
      <h1 className="text-3xl font-semibold">Sign in</h1>
      <Link href="/today" className="ml-btn ml-btn-primary w-full">Continue as Maya (demo)</Link>
      {configured ? (
        google ? (
          <div className="space-y-2 text-sm">
            <p>Signed in with Google{google.name ? ` as ${google.name}` : ''}. <Link className="ml-link" href="/connections">Import your calendar</Link></p>
            <form action={google_out}><button className="ml-link">Sign out</button></form>
          </div>
        ) : (
          <form action={google_in}>
            <button className="ml-btn ml-btn-ghost w-full">Sign in with Google</button>
            <p className="mt-2 text-xs ml-muted">Read-only access to your Google Calendar.</p>
          </form>
        )
      ) : (
        <div>
          <button disabled className="ml-btn ml-btn-ghost w-full">Sign in with Google</button>
          <p className="mt-2 text-xs ml-muted">Google sign-in is not configured on this server.</p>
        </div>
      )}
    </section>
  );
}
