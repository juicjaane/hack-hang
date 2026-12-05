import { z } from "zod";
import { readStore } from "@/lib/store";
import { getProfile } from "@/seams/profile";
import { draftOutreach, wordCount } from "@/modules/c/outreach";
export async function POST(request: Request) {
  const body = z
    .object({ labId: z.string().min(1).max(100) })
    .safeParse(await request.json().catch(() => null));
  if (!body.success)
    return Response.json(
      { error: "Choose a research profile." },
      { status: 400 },
    );
  const lab = readStore().labs.find((l) => l.id === body.data.labId);
  if (!lab?.papers.length)
    return Response.json(
      { error: "This research profile has no sourced paper." },
      { status: 404 },
    );
  let result;
  try {
    result = await draftOutreach(lab, getProfile());
  } catch {
    return Response.json(
      {
        error:
          "A draft could not fit this paper title within 120 words. Choose another research profile.",
      },
      { status: 422 },
    );
  }
  return Response.json({
    body: result.value,
    live: result.live,
    words: wordCount(result.value),
  });
}
