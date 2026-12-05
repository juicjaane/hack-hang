// Speech-to-text via Google's Gemini API (plain REST, no SDK — avoids adding a new dependency
// for one call). This is a separate provider from Claude (src/lib/claude.ts) and the exact
// request shape below was grounded against Gemini's live docs on 2026-12-05, not guessed from
// training data, since this codebase has no built-in Gemini reference the way it does for
// Claude. Model availability can change: if GEMINI_API_KEY is unset, or the call fails for any
// reason (bad model id, network, auth), transcribe() returns live:false and the caller must
// fall back to another transcription path. Nothing in this file ever throws out to the caller.

const DEFAULT_MODEL = 'gemini-3.5-flash-lite'; // confirmed in Gemini's current pricing table (2026-12-05);
// not independently re-verified beyond that — override with GEMINI_MODEL if this 404s.

export async function transcribeAudio(bytes: Buffer, mimeType: string): Promise<{ text: string; live: boolean }> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return { text: '', live: false };
  const model = process.env.GEMINI_MODEL || DEFAULT_MODEL;
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 20_000);
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-goog-api-key': apiKey },
      signal: controller.signal,
      body: JSON.stringify({
        contents: [{
          parts: [
            { text: 'Generate a transcript of the speech. Reply with only the transcript, no commentary.' },
            { inline_data: { mime_type: mimeType, data: bytes.toString('base64') } },
          ],
        }],
      }),
    });
    clearTimeout(timeout);
    if (!res.ok) {
      console.error('Gemini transcription request failed:', res.status, await res.text().catch(() => ''));
      return { text: '', live: false };
    }
    const data = (await res.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    };
    const text = (data.candidates?.[0]?.content?.parts ?? []).map((p) => p.text ?? '').join('').trim();
    return text ? { text, live: true } : { text: '', live: false };
  } catch (err) {
    console.error('Gemini transcription error:', (err as Error).message);
    return { text: '', live: false };
  }
}
