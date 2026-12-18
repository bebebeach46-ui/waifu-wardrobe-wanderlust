import { describe, expect, it } from "vitest";
import { buildRandomaMorgue } from "./randoma";
import { buildCampaignSummary, EMPTY_RUN_STATS } from "../components/CampaignProgress";
const records = [{ name: "Veil", relationship: -10, race: "Elf" }, { name: "Dawn", relationship: 10, race: "Orc" }];
describe("posthumous Randoma disclosure", () => {
  it.each([['campaign', 'victory'], ['perpetual', 'death'], ['lovequest', 'death']])("does not reveal identities in %s %s", (mode, kind) => {
    expect(buildRandomaMorgue(mode, kind, records)).toBe("");
  });
  it("marks actual Randoma, attributes killers and recognizes soulmate protection", () => {
    const log = buildRandomaMorgue("campaign", "death", records, "Veil", { Dawn: 2 });
    expect(log).toContain("R Veil (Elf, bond -10) — Fatal nemesis plot");
    expect(log).toContain("R Dawn (Orc, bond 10) — Foiled 2 hostile plots");
    expect(buildRandomaMorgue("campaign", "death", [])).toBe("");
  });
  it("keeps victory summaries uncertain even if given hidden names", () => {
    const p = { kind: "victory" as const, run: EMPTY_RUN_STATS, heirs: 50, companions: records, reserve: [],
      fame: 1000, quests: 100, level: 20, championsDefeated: 3, revealedRandomaNames: ["Dawn", "Veil"] };
    expect(buildCampaignSummary(p)).not.toContain("R Dawn");
    expect(buildCampaignSummary({ ...p, kind: "death" })).toContain("R Dawn");
  });
});