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

const assert = {
  equal(actual: unknown, expected: unknown) {
    if (!Object.is(actual, expected)) throw new Error(`Expected ${String(expected)}, received ${String(actual)}`);
  },
};

const test = (name: string, run: () => void) => {
  run();
  console.log(`✓ ${name}`);
};

test("offers both the 5-minute and full 6-hour skirmish limits", () => {
  assert.equal(LOVE_QUEST_TIME_OPTIONS[0], 5);
  assert.equal(LOVE_QUEST_TIME_OPTIONS[LOVE_QUEST_TIME_OPTIONS.length - 1], 360);
  assert.equal(createLoveQuestState(5).remainingMs, 300_000);
  assert.equal(createLoveQuestState(360).remainingMs, 21_600_000);
});

test("counts down only when the active-play clock is advanced", () => {
  const start = createLoveQuestState(5);
  assert.equal(advanceLoveQuestClock(start, 60_000).remainingMs, 240_000);
  assert.equal(start.remainingMs, 300_000);
  assert.equal(advanceLoveQuestClock({ ...start, stage: "dynasty" }, 999_999).remainingMs, 300_000);
});

test("unlocks Bond 10 for the sole fated companion", () => {
  const result = prepareLoveSoulmate({ bondCap: 1, capLocked: true, compatibility: 0, progressionRate: 0.2 });
  assert.equal(result.bondCap, 10);
  assert.equal(result.capLocked, false);
  assert.equal(canRecruitDuringLoveQuest("skirmish"), false);
  assert.equal(canRecruitDuringLoveQuest("dynasty"), false);
  assert.equal(canRecruitDuringLoveQuest("succession"), true);
});

test("requires 50 heirs, class-leading fame, and retirement level together", () => {
  assert.equal(getDynastyProgress("Warrior", 999, 30, 60).canRetire, false);
  assert.equal(getDynastyProgress("Warrior", 1000, 19, 60).canRetire, false);
  assert.equal(getDynastyProgress("Warrior", 1000, 20, 49).canRetire, false);
  assert.equal(getDynastyProgress("Warrior", DYNASTY_FAME_REQUIRED, DYNASTY_LEVEL_REQUIRED, DYNASTY_HEIR_GOAL).canRetire, true);
});

test("uses recognizable class-leading titles", () => {
  assert.equal(getClassDestiny("Warrior").title, "General");
  assert.equal(getClassDestiny("Mage").title, "Archmage");
  assert.equal(getClassDestiny("Scavenger").title, "Master Merchant");
  assert.equal(getClassDestiny("War Priest").title, "High Priest");
});
