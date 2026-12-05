// Owner: A. Onboarding: four questions, one at a time, each answer saved as a profile fact.
import { QUESTIONS } from '@/modules/a/onboarding';
import { Chat } from './Chat';

export const dynamic = 'force-dynamic';

export default function Page() {
  return (
    <section className="mx-auto max-w-2xl">
      <p className="ml-eyebrow">Four questions</p>
      <h1 className="mt-1 text-3xl font-semibold">Let&apos;s get to know you</h1>
      <p className="mt-2 text-sm ml-muted">I&apos;ll use your answers to plan a week that fits how you actually live.</p>
      <Chat first={QUESTIONS[0]} total={QUESTIONS.length} />
    </section>
  );
}
