// Owner: C. Stub page.
import { readStore } from '@/lib/store';
export const dynamic = 'force-dynamic';
export default function Page() {
  const s = readStore();
  return (<section><h1 className="text-2xl font-semibold">Research</h1><ul className="mt-4 list-disc pl-5">{s.labs.length ? s.labs.map((l) => <li key={l.id}>{l.name}</li>) : <li>No labs fetched yet.</li>}</ul></section>);
}
