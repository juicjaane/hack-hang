import { acceptRebalance } from '@/seams/rebalance';

export async function POST(req: Request) {
  const { id, changeIds } = await req.json();
  try {
    return Response.json(await acceptRebalance(String(id), Array.isArray(changeIds) ? changeIds : undefined));
  } catch (err) {
    return Response.json({ error: (err as Error).message }, { status: 404 });
  }
}
