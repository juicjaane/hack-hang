import { readStore } from "@/lib/store";
import { getProfile } from "@/seams/profile";
import { rankLabs } from "@/modules/c/research";
export async function POST() {
  const result = await rankLabs(readStore().labs, getProfile());
  return Response.json({ matches: result.value, live: result.live });
}
