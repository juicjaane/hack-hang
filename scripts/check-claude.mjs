// One tiny live call, same request shape as src/lib/claude.ts.
import Anthropic from '@anthropic-ai/sdk';

const client = new Anthropic({ timeout: 45_000, maxRetries: 0 });
const params = {
  model: 'claude-sonnet-5-5', max_tokens: 2000, thinking: { type: 'adaptive' }, output_config: { effort: 'medium' },
  system: [{ type: 'text', text: 'Reply with the single word ready.', cache_control: { type: 'ephemeral' } }],
  messages: [{ role: 'user', content: 'status?' }],
};
try {
  await client.beta.messages.create({ ...params, betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' });
  console.log('OK (with refusal fallback)');
} catch (err) {
  console.log('Beta request failed:', err.message);
  await client.messages.create(params);
  console.log('OK (plain request)');
}
