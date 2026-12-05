// Owner: A. Stub page.
import { readStore } from '@/lib/store';
export const dynamic = 'force-dynamic';
export default function Page() {
  const s = readStore();
  return (<section><h1 className="text-2xl font-semibold">Today</h1><ul className="mt-4 list-disc pl-5">{s.tasks.map((t) => <li key={t.id}>{t.title}</li>)}</ul></section>);
}
