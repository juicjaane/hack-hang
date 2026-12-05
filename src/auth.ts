// Owner: A. Auth.js v5: Google sign-in, JWT sessions, no DB. Calendar is read-only.
import NextAuth, { type Session } from 'next-auth';
import Google from 'next-auth/providers/google';

export const SCOPES = 'openid email profile https://www.googleapis.com/auth/calendar.readonly';

/** True only when every Google env var is set. Callers must check this before `auth()`. */
export const googleConfigured = () =>
  !!(process.env.AUTH_SECRET && process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET);

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [Google({ authorization: { params: { scope: SCOPES } } })],
  session: { strategy: 'jwt' },
  trustHost: true,
  callbacks: {
    jwt({ token, account }) {
      if (account?.access_token) {
        token.access_token = account.access_token;
        token.expires_at = account.expires_at;
      }
      return token;
    },
    session({ session, token }) {
      return { ...session, accessToken: token.access_token as string | undefined };
    },
  },
});

/** The signed-in user's Google access token, or null (never throws, never needs Google env). */
export async function googleSession(): Promise<{ name: string | null; accessToken: string | null } | null> {
  if (!googleConfigured()) return null;
  try {
    const s = (await auth()) as (Session & { accessToken?: string }) | null;
    if (!s?.user) return null;
    return { name: s.user.name ?? null, accessToken: s.accessToken ?? null };
  } catch {
    return null;
  }
}
