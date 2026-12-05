// Owner: A. Stub page.
import { readStore } from '@/lib/store';
export const dynamic = 'force-dynamic';
export default function Page() {
  const s = readStore();
  return (<section><h1 className="text-2xl font-semibold">How I see you</h1><ul className="mt-4 list-disc pl-5">{s.facts.map((f) => <li key={f.key}>{f.label} ({f.source})</li>)}</ul></section>);
}
