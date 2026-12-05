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
      <h1 className="text-2xl font-semibold">Sign in</h1>
      <Link href="/today" className="block rounded border bg-black px-4 py-2 text-center text-white">Continue as Maya (demo)</Link>
      {configured ? (
        google ? (
          <div className="space-y-2 text-sm">
            <p>Signed in with Google{google.name ? ` as ${google.name}` : ''}. <Link className="underline" href="/connections">Import your calendar</Link></p>
            <form action={google_out}><button className="underline">Sign out</button></form>
          </div>
        ) : (
          <form action={google_in}>
            <button className="w-full rounded border px-4 py-2">Sign in with Google</button>
            <p className="mt-1 text-xs text-gray-500">Read-only access to your Google Calendar.</p>
          </form>
        )
      ) : (
        <div>
          <button disabled className="w-full rounded border px-4 py-2 opacity-50">Sign in with Google</button>
          <p className="mt-1 text-xs text-gray-500">Google sign-in is not configured on this server.</p>
        </div>
      )}
    </section>
  );
}
