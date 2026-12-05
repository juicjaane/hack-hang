// Speech-to-text front door: Gemini when GEMINI_API_KEY is set and it succeeds, otherwise the
// caller (VoiceAgent.tsx) falls back to the browser's built-in speech recognition. This route
// never 500s on a missing key or a Gemini failure — it just reports live:false so the client
// can degrade gracefully.
import { transcribeAudio } from '@/lib/gemini';

const MAX_BYTES = 15 * 1024 * 1024; // keep well under Gemini's 20MB inline-request ceiling

export async function POST(req: Request) {
  const form = await req.formData().catch(() => null);
  const file = form?.get('audio');
  if (!(file instanceof File) || file.size === 0) {
    return Response.json({ transcript: '', live: false, error: 'No audio received.' }, { status: 400 });
  }
  if (file.size > MAX_BYTES) {
    return Response.json({ transcript: '', live: false, error: 'Recording too long.' }, { status: 413 });
  }
  const bytes = Buffer.from(await file.arrayBuffer());
  const mimeType = file.type || 'audio/webm';
  const { text, live } = await transcribeAudio(bytes, mimeType);
  return Response.json({ transcript: text, live });
}
