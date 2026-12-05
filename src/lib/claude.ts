import Anthropic from '@anthropic-ai/sdk';

export const MODELS = { opus: 'claude-opus-5-5', sonnet: 'claude-sonnet-5-5', haiku: 'claude-haiku-5-5' } as const;

/** Real API when ANTHROPIC_API_KEY is set; otherwise, or on any failure, fallback(). */
export async function callClaude<T>(a: {
  model: keyof typeof MODELS; system: string; messages: Anthropic.MessageParam[]; tools?: Anthropic.Tool[];
  maxTokens?: number; parse: (m: Anthropic.Message) => T; fallback: () => T;
}): Promise<{ value: T; live: boolean }> {
  if (!process.env.ANTHROPIC_API_KEY) return { value: a.fallback(), live: false };
  try {
    const client = new Anthropic({ timeout: 45_000, maxRetries: 0 });
    const params = {
      model: MODELS[a.model],
      max_tokens: a.maxTokens ?? 8000,
      thinking: { type: 'adaptive' as const },
      output_config: { effort: 'medium' as const },
      system: [{ type: 'text' as const, text: a.system, cache_control: { type: 'ephemeral' as const } }],
      messages: a.messages,
      ...(a.tools ? { tools: a.tools, tool_choice: { type: 'auto' as const } } : {}),
    };
    // Server-side refusal fallback is not offered for Haiku.
    const plain = () => client.messages.create(params);
    const withRefusalFallback = async () => {
      try {
        return (await client.beta.messages.create({
          ...(params as unknown as Anthropic.Beta.MessageCreateParamsNonStreaming),
          betas: ['server-side-fallback-2026-07-01'],
          fallbacks: 'default',
        })) as unknown as Anthropic.Message;
      } catch (err) {
        if (!(err instanceof Anthropic.BadRequestError)) throw err;
        console.error('Beta request rejected, retrying without refusal fallback:', err.message);
        return plain();
      }
    };
    const message = a.model === 'haiku' ? await plain() : await withRefusalFallback();
    if (message.stop_reason === 'refusal') throw new Error('refusal');
    return { value: a.parse(message), live: true };
  } catch (err) {
    console.error('Claude call failed, using fallback:', (err as Error).message);
    return { value: a.fallback(), live: false };
  }
}
