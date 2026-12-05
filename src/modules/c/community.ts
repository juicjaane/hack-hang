import { readStore, writeStore } from "@/lib/store";
import { findPartners } from "@/seams/partners";
import { overlaps } from "./schedule";
export const INVITE = {
  start: "2026-12-10T21:00:00-05:00",
  end: "2026-12-10T23:00:00-05:00",
  place: "Gates",
};
export function joinStudyGroup() {
  const partners = findPartners("15-213", INVITE)
    .filter((c) => c.place === INVITE.place)
    .map((c) => c.name);
  if (!partners.length)
    return {
      ok: false,
      message: "No classmates are available for this invitation.",
    };
  const existing = readStore().events.find((e) => e.id === "blk_malloc_thu");
  if (
    existing &&
    (existing.start !== INVITE.start ||
      existing.end !== INVITE.end ||
      existing.place !== INVITE.place)
  ) {
    return {
      ok: false,
      message:
        "Your Malloc block is at a different time or place. Open Week and accept the proposed Thursday 9pm Gates move before joining.",
    };
  }
  let result = { ok: false, message: "Could not join this group." };
  writeStore((s) => {
    const block =
      s.events.find((e) => e.id === "blk_malloc_thu") ??
      s.events.find((e) => e.id === "evt_community_15213_thu");
    const conflict = s.events.find(
      (e) => e.id !== block?.id && overlaps(e, INVITE),
    );
    if (conflict) {
      result = {
        ok: false,
        message: `This group overlaps ${conflict.title}. Resolve that conflict in Week first.`,
      };
      return;
    }
    if (block) {
      if (
        block.start !== INVITE.start ||
        block.end !== INVITE.end ||
        block.place !== INVITE.place
      ) {
        result = {
          ok: false,
          message: "Your study block has moved. Check Week before joining.",
        };
        return;
      }
      const already = partners.every((p) => block.partners?.includes(p));
      block.partners = [...new Set([...(block.partners ?? []), ...partners])];
      result = {
        ok: true,
        message: already
          ? "You are already in this study group. No duplicate was added."
          : "Joined! Your study block now includes the group.",
      };
    } else {
      s.events.push({
        id: "evt_community_15213_thu",
        title: "15-213 study group",
        domain: "academics",
        ...INVITE,
        flexibility: "movable",
        source: "community",
        partners,
      });
      result = {
        ok: true,
        message: "Joined! A study group block was added to your week.",
      };
    }
  });
  return result;
}
