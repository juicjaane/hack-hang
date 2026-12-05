// Owner: A.
import { readStore } from '@/lib/store';
import { CanvasForm } from './CanvasForm';

export const dynamic = 'force-dynamic';

export default function Page() {
  const s = readStore();
  const canvas = s.tasks.filter((t) => t.source === 'canvas');
  return (
    <section className="space-y-6">
      <h1 className="text-2xl font-semibold">Connections</h1>
      <div className="rounded-lg border p-4">
        <h2 className="font-medium">Canvas</h2>
        <p className="mb-3 text-sm text-gray-500">
          Assignments due in the next 14 days become tasks. {s.connections.canvas ? `Last import: ${s.connections.canvas}.` : 'Not imported yet.'}
          {canvas.length ? ` ${canvas.length} Canvas task${canvas.length === 1 ? '' : 's'} in your plan.` : ''}
        </p>
        <CanvasForm />
      </div>
    </section>
  );
}
