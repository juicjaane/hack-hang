// Owner: C. Stub page.
import { readStore } from '@/lib/store';
export const dynamic = 'force-dynamic';
export default function Page() {
  const s = readStore();
  return (<section><h1 className="text-2xl font-semibold">Community</h1><ul className="mt-4 list-disc pl-5">{s.classmates.map((c) => <li key={c.id}>{c.name}, {c.course} section {c.section}</li>)}</ul></section>);
}
