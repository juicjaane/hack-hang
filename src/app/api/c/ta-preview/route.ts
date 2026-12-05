import { z } from "zod";
import { readStore } from "@/lib/store";
import { triggerRebalance } from "@/seams/rebalance";
import { loadCheck } from "@/seams/load";
import { meetingEvents } from "@/modules/c/schedule";
export async function POST(request: Request) {
  const body = z
    .object({ openingId: z.string().min(1).max(100) })
    .safeParse(await request.json().catch(() => null));
  if (!body.success)
    return Response.json({ error: "Choose a TA role." }, { status: 400 });
  const opening = readStore().ta.find((t) => t.id === body.data.openingId);
  if (!opening)
    return Response.json({ error: "TA role not found." }, { status: 404 });
  const preview = await triggerRebalance(
    { kind: "what_if", addEvents: meetingEvents(opening) },
    { dryRun: true },
  );
  return Response.json({ preview, load: loadCheck(opening.hoursPerWeek) });
}
