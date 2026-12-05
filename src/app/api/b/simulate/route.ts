import { at } from '@/fixtures/maya';
import { upsertFromSource } from '@/seams/ingest';

export async function POST() {
  return Response.json(await upsertFromSource([
    { externalId: 'janestreet_oa', title: 'Jane Street OA', domain: 'recruiting', dueAt: at(10, '23:59'), estMinutes: 90, priority: 5, source: 'screenshot' },
    { externalId: 'janestreet_oa_prep', title: 'Jane Street OA prep', domain: 'recruiting', dueAt: at(10, '19:00'), estMinutes: 60, priority: 4, source: 'screenshot' },
  ]));
}
