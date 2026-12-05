// Owner: C. Stub page.
import { readStore } from '@/lib/store';
export const dynamic = 'force-dynamic';
export default function Page() {
  const s = readStore();
  return (<section><h1 className="text-2xl font-semibold">TA roles</h1><ul className="mt-4 list-disc pl-5">{s.ta.map((t) => <li key={t.id}>{t.course}: {t.hoursPerWeek} h/wk</li>)}</ul></section>);
}
