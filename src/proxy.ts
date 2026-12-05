// Password gate for hosted copies. The app has no per-user accounts, so a public URL needs one.
// Local development (no APP_PASSWORD, not on Railway) is unaffected.
import { NextResponse, type NextRequest } from 'next/server';

export function proxy(request: NextRequest) {
  const password = process.env.APP_PASSWORD;
  if (!password) {
    return process.env.RAILWAY_ENVIRONMENT_NAME
      ? new NextResponse('Set the APP_PASSWORD variable in Railway, then redeploy.', { status: 503 })
      : NextResponse.next();
  }
  const [scheme, encoded] = (request.headers.get('authorization') ?? '').split(' ');
  if (scheme === 'Basic' && encoded) {
    try {
      const decoded = atob(encoded);
      if (decoded.slice(decoded.indexOf(':') + 1) === password) return NextResponse.next();
    } catch { /* malformed header: ask again */ }
  }
  return new NextResponse('Password required.', { status: 401, headers: { 'WWW-Authenticate': 'Basic realm="AI Life Copilot"' } });
}
