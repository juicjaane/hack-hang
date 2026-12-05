import { readStore } from "@/lib/store";
import { getProfile } from "@/seams/profile";
import { keywordMatches } from "@/modules/c/research";
import ResearchResults from "./results";
export const dynamic = "force-dynamic";
export default function Page() {
  return (
    <section className="mx-auto max-w-5xl space-y-6">
      <header>
        <p className="text-sm font-medium uppercase tracking-widest text-teal-600">
          Your next chapter
        </p>
        <h1 className="mt-2 text-3xl font-semibold">
          Find your research people
        </h1>
        <p className="mt-3 max-w-2xl opacity-70">
          Explore CMU systems research through real papers. These are research
          matches, not confirmed openings.
        </p>
      </header>
      <ResearchResults
        initial={keywordMatches(readStore().labs, getProfile())}
      />
    </section>
  );
}
