// Owner: A. Stub page.
import { readStore } from '@/lib/store';
export const dynamic = 'force-dynamic';
export default function Page() {
  const s = readStore();
  return (<section><h1 className="text-2xl font-semibold">Login</h1><ul className="mt-4 list-disc pl-5">{<li><a className="underline" href="/today">Continue as Maya (demo)</a></li>}</ul></section>);
}
