import { resetStore } from '@/lib/store';

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  resetStore(body.mode === 'pre_onboarding' ? 'pre_onboarding' : 'full');
  return Response.json({ ok: true });
}
