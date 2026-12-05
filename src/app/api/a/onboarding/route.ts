// Owner: A. One onboarding answer -> Sonnet with strict save_profile_fact -> saveProfileFact.
import type Anthropic from '@anthropic-ai/sdk';
import { callClaude } from '@/lib/claude';
import { getProfile, saveProfileFact } from '@/seams/profile';
import type { ProfileFact } from '@/lib/types';
import { QUESTIONS, SAVE_PROFILE_FACT, SYSTEM, keywordExtract, toFact, transcriptText, type Extracted } from '@/modules/a/onboarding';

export const dynamic = 'force-dynamic';

type Body = { step: number; answer: string; transcript?: { q: string; a: string }[] };

export async function GET() {
  return Response.json({ question: QUESTIONS[0], total: QUESTIONS.length });
}

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as Partial<Body>;
  const step = Math.max(0, Math.min(QUESTIONS.length - 1, Number(body.step) || 0));
  const answer = String(body.answer ?? '').slice(0, 2000).trim();
  if (!answer) return Response.json({ error: 'empty answer' }, { status: 400 });

  const turns = [...(body.transcript ?? []).slice(0, step), { q: QUESTIONS[step], a: answer }];
  const { value, live } = await callClaude<{ items: Extracted[]; reply: string | null }>({
    model: 'sonnet',
    system: SYSTEM,
    tools: [SAVE_PROFILE_FACT],
    maxTokens: 4000,
    messages: [{ role: 'user', content: `<transcript>\n${transcriptText(turns)}\n</transcript>\n\nRecord the facts in A${turns.length}.` }],
    parse: (m: Anthropic.Message) => {
      const items = m.content.flatMap((b) => (b.type === 'tool_use' && b.name === 'save_profile_fact' ? [b.input as Extracted] : []));
      if (!items.length) throw new Error('no save_profile_fact call');
      const reply = m.content.flatMap((b) => (b.type === 'text' ? [b.text] : [])).join(' ').trim();
      return { items, reply: reply || null };
    },
    fallback: () => ({ items: keywordExtract(step, answer), reply: null }),
  });

  const saved: ProfileFact[] = [];
  // A live reply whose tool calls carry nothing usable still gets the keyword backstop.
  const items = value.items.some((x) => toFact(x, getProfile())) ? value.items : keywordExtract(step, answer);
  for (const x of items) {
    const r = toFact(x, getProfile());
    if (!r) continue;
    saveProfileFact(r.fact, r.patch);
    saved.push(r.fact);
  }
  const next = step + 1 < QUESTIONS.length ? QUESTIONS[step + 1] : null;
  return Response.json({ saved, reply: value.reply, next, step: step + 1, live });
}
