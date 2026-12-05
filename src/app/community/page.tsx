import Link from "next/link";
import { readStore } from "@/lib/store";
import { findPartners } from "@/seams/partners";
import { INVITE } from "@/modules/c/community";
import Join from "./join";
export const dynamic = "force-dynamic";
export default function Page() {
  const classmates = readStore().classmates.filter(
    (c) => c.course === "15-213",
  );
  const partners = findPartners("15-213", INVITE).filter(
    (c) => c.place === INVITE.place,
  );
  return (
    <section className="mx-auto max-w-5xl space-y-8">
      <header>
        <p className="ml-eyebrow">Better together</p>
        <h1 className="mt-2 text-3xl font-semibold">Your 15-213 cohort</h1>
        <p className="mt-3 text-sm ml-muted">
          Fictional classmates for the demo. Joining changes only your local
          demo calendar; no invitations are sent.
        </p>
      </header>
      <article className="ml-card ml-card-accent">
        <p className="ml-eyebrow">
          A study session that lines up
        </p>
        <h2 className="mt-2 text-xl font-semibold">
          Thursday, December 10 <span className="ml-mono">· 9–11pm ET</span> · Gates
        </h2>
        <p className="mt-3">
          {partners.length
            ? `${partners.map((c) => c.name).join(" and ")} work at Gates around 9pm Thursday. Join them?`
            : "No classmates are currently available for this session."}
        </p>
        <p className="mt-3 text-sm ml-muted">
          The existing Malloc study block is reused. If it is still in the
          afternoon, accept the proposed evening move in Week first.
        </p>
        {partners.length > 0 && <Join />}
        <Link href="/week" className="ml-link mt-4 inline-block text-sm">
          Open Week →
        </Link>
      </article>
      <div className="grid gap-4 sm:grid-cols-3">
        {classmates.map((c) => (
          <article key={c.id} className="ml-card ml-card-hover">
            <h2 className="font-semibold">{c.name}</h2>
            <p className="mt-2 text-sm ml-muted">
              {c.course} · Section {c.section}
              <br />
              {c.place}
            </p>
            <p className="mt-3">
              {partners.some((p) => p.id === c.id)
                ? <span className="ml-chip ml-chip-accent">Available for this session</span>
                : <span className="ml-chip">Different study window</span>}
            </p>
          </article>
        ))}
      </div>
      {!classmates.length && (
        <p className="ml-muted">No classmates loaded. Reset demo to restore the fictional cohort.</p>
      )}
    </section>
  );
}
