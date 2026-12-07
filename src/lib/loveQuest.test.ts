import { describe, expect, it } from "bun:test";
import {
  advanceLoveQuestClock,
  canRecruitDuringLoveQuest,
  createLoveQuestState,
  DYNASTY_FAME_REQUIRED,
  DYNASTY_HEIR_GOAL,
  DYNASTY_LEVEL_REQUIRED,
  getClassDestiny,
  getDynastyProgress,
  LOVE_QUEST_TIME_OPTIONS,
  prepareLoveSoulmate,
} from "./loveQuest";

describe("LoveQuest rules", () => {
  it("offers both the 5-minute and full 6-hour skirmish limits", () => {
    expect(LOVE_QUEST_TIME_OPTIONS[0]).toBe(5);
    expect(LOVE_QUEST_TIME_OPTIONS[LOVE_QUEST_TIME_OPTIONS.length - 1]).toBe(360);
    expect(createLoveQuestState(5).remainingMs).toBe(300_000);
    expect(createLoveQuestState(360).remainingMs).toBe(21_600_000);
  });

  it("counts down only when the active-play clock is advanced", () => {
    const start = createLoveQuestState(5);
    expect(advanceLoveQuestClock(start, 60_000).remainingMs).toBe(240_000);
    expect(start.remainingMs).toBe(300_000);
    expect(advanceLoveQuestClock({ ...start, stage: "dynasty" }, 999_999).remainingMs).toBe(300_000);
  });

  it("unlocks Bond 10 for the sole fated companion", () => {
    const result = prepareLoveSoulmate({ bondCap: 1, capLocked: true, compatibility: 0, progressionRate: 0.2 });
    expect(result.bondCap).toBe(10);
    expect(result.capLocked).toBe(false);
    expect(canRecruitDuringLoveQuest("skirmish")).toBe(false);
    expect(canRecruitDuringLoveQuest("dynasty")).toBe(false);
    expect(canRecruitDuringLoveQuest("succession")).toBe(true);
  });

  it("requires 50 heirs, class-leading fame, and retirement level together", () => {
    expect(getDynastyProgress("Warrior", 999, 30, 60).canRetire).toBe(false);
    expect(getDynastyProgress("Warrior", 1000, 19, 60).canRetire).toBe(false);
    expect(getDynastyProgress("Warrior", 1000, 20, 49).canRetire).toBe(false);
    expect(getDynastyProgress("Warrior", DYNASTY_FAME_REQUIRED, DYNASTY_LEVEL_REQUIRED, DYNASTY_HEIR_GOAL).canRetire).toBe(true);
  });

  it("uses recognizable class-leading titles", () => {
    expect(getClassDestiny("Warrior").title).toBe("General");
    expect(getClassDestiny("Mage").title).toBe("Archmage");
    expect(getClassDestiny("Scavenger").title).toBe("Master Merchant");
    expect(getClassDestiny("War Priest").title).toBe("High Priest");
  });
});
