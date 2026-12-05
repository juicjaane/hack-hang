'use server';
// Owner: A.
import { revalidatePath } from 'next/cache';
import { googleSession } from '@/auth';
import { importCanvas } from '@/modules/a/canvas';
import { importGoogleCalendar } from '@/modules/a/gcal';

export type CanvasState = { message: string; ok: boolean; count?: number; rebalanceId?: string | null } | null;

export async function importCanvasAction(_prev: CanvasState, form: FormData): Promise<CanvasState> {
  const url = String(form.get('url') ?? '');
  if (!url) return { ok: false, message: 'Paste your Canvas calendar feed URL.' };
  const r = await importCanvas(url);
  revalidatePath('/today');
  if (!r.ok) return { ok: false, message: r.error };
  return { ok: true, count: r.count, rebalanceId: r.rebalanceId,
    message: r.count ? `Imported ${r.count} assignment${r.count === 1 ? '' : 's'} due in the next 14 days.` : 'No assignments due in the next 14 days.' };
}

export type GcalState = { message: string; ok: boolean } | null;

export async function importGcalAction(_prev: GcalState): Promise<GcalState> {
  const g = await googleSession();
  if (!g?.accessToken) return { ok: false, message: 'Sign in with Google first.' };
  const r = await importGoogleCalendar(g.accessToken);
  revalidatePath('/today');
  revalidatePath('/week');
  if (!r.ok) return { ok: false, message: r.error };
  return { ok: true, message: `Imported ${r.count} event${r.count === 1 ? '' : 's'} for Dec 7–13 (all-day events skipped).` };
}
