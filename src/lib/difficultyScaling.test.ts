import { afterEach, describe, expect, it, vi } from "vitest";
import { calculateQuestRank, generateQuest, rollQuestPerformance } from "./questGenerator";
import { performanceDifficultyPenalty, scaleQuestFame } from "./difficultyScaling";

afterEach(() => vi.restoreAllMocks());
describe("difficulty-scaled achievement", () => {
  it("raises available quest ranks without bypassing early caps", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    expect(calculateQuestRank(20, 3, 0, 0, 6).rank).toBeGreaterThan(calculateQuestRank(20, 3, 0, 0, 1).rank);
    expect(calculateQuestRank(1, 13, 0, 0, 6).rank).toBeLessThanOrEqual(2);
    expect(generateQuest({ difficulty: 6, dangerLevel: 3 }, 20).rank.rank)
      .toBeGreaterThan(generateQuest({ difficulty: 1, dangerLevel: 3 }, 20).rank.rank);
  });
  it("makes high performance harder, especially on high-ranked quests", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.9);
    const basic = rollQuestPerformance(30, 6, 0, 0, false, 1);
    const cursed = rollQuestPerformance(30, 6, 0, 0, false, 6);
    expect(basic.grade).toBe(10);
    expect(cursed.grade).toBeLessThan(basic.grade);
    expect(performanceDifficultyPenalty(6, 9)).toBeGreaterThan(performanceDifficultyPenalty(6, 1));
    expect(rollQuestPerformance(50, 10, 0, 300, true, 6).grade).toBeGreaterThanOrEqual(7);
  });
  it("scales fame with both difficulty and quest rank without mutating grade templates", () => {
    expect(scaleQuestFame(8, 1, 1)).toBe(8);
    expect(scaleQuestFame(8, 6, 1)).toBe(18);
    expect(scaleQuestFame(8, 6, 10)).toBe(35);
    expect(scaleQuestFame(0, 6, 10)).toBe(0);
    expect(scaleQuestFame(-2, 6, 10)).toBe(-9);
    vi.spyOn(Math, "random").mockReturnValue(0.9);
    expect(rollQuestPerformance(50, 10, 0, 300, true, 6).fameGain).toBe(129);
    expect(rollQuestPerformance(50, 10, 0, 300, true, 1).fameGain).toBe(57);
  });
  it("scales failed quest infamy too", () => {
    vi.spyOn(Math, "random").mockReturnValue(0);
    expect(rollQuestPerformance(1, 10, 0, 0, false, 6).fameGain).toBe(-9);
  });
});