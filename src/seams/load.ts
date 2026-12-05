// Owner: A
import { getProfile } from './profile';

export function loadCheck(extra = 0): { required: number; available: number; status: 'ok'|'tight'|'over' } {
  const p = getProfile();
  const required = p.units + p.extraHours + extra;
  const available = 7 * (16 - 5) - 4 - 6;
  const ratio = required / available;
  return { required, available, status: ratio <= 0.85 ? 'ok' : ratio <= 1 ? 'tight' : 'over' };
}
