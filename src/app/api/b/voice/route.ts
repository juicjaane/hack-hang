import { handleVoice } from '@/modules/b/voice/command';

export async function POST(req: Request) {
  const { transcript } = await req.json();
  const text = String(transcript ?? '').trim().slice(0, 500);
  if (!text) return Response.json({ rebalanceId: null, reply: "I didn't catch that." });
  return Response.json(await handleVoice(text));
}
