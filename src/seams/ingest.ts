// Owner: A
import { now } from '@/lib/clock';
import { writeStore } from '@/lib/store';
import type { Task } from '@/lib/types';
import { triggerRebalance } from './rebalance';

export async function upsertFromSource(items: Omit<Task, 'id'>[]): Promise<{ taskIds: string[]; rebalanceId: string | null }> {
  const tasks: Task[] = items.map((t) => ({ ...t, id: `task_${t.externalId}` }));
  const fresh: string[] = [];
  writeStore((s) => {
    for (const t of tasks) {
      const i = s.tasks.findIndex((x) => x.id === t.id);
      if (i >= 0) s.tasks[i] = t; else { s.tasks.push(t); fresh.push(t.id); }
    }
  });
  const week = now().getTime() + 7 * 86_400_000;
  const urgent = tasks.some((t) => fresh.includes(t.id) && new Date(t.dueAt).getTime() <= week);
  const rebalance = urgent ? await triggerRebalance({ kind: 'new_task', taskIds: fresh }) : null;
  return { taskIds: tasks.map((t) => t.id), rebalanceId: rebalance?.id ?? null };
}
