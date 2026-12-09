export const LOVE_QUEST_TIME_OPTIONS = [5, 15, 30, 60, 180, 360] as const;
export const DEFAULT_LOVE_QUEST_MINUTES = 30;
export const DYNASTY_HEIR_GOAL = 50;
export const DYNASTY_FAME_REQUIRED = 1000;
export const DYNASTY_LEVEL_REQUIRED = 20;

export type LoveQuestStage = "skirmish" | "soulmate" | "dynasty" | "succession";

export interface LoveQuestState {
  stage: LoveQuestStage;
  timeLimitMinutes: number;
  initialMs: number;
  remainingMs: number;
  soulmateName: string | null;
  overtures: number;
  dynastyFounded: boolean;
  founderName?: string;
  founderTitle?: string;
}

export const createLoveQuestState = (minutes: number = DEFAULT_LOVE_QUEST_MINUTES): LoveQuestState => {
  const selected = LOVE_QUEST_TIME_OPTIONS.includes(minutes as (typeof LOVE_QUEST_TIME_OPTIONS)[number])
    ? minutes
    : DEFAULT_LOVE_QUEST_MINUTES;
  const initialMs = selected * 60_000;
  return {
    stage: "skirmish",
    timeLimitMinutes: selected,
    initialMs,
    remainingMs: initialMs,
    soulmateName: null,
    overtures: 0,
    dynastyFounded: false,
  };
};

/** Advance only active play. Callers simply do not call this while away/hidden. */
export const advanceLoveQuestClock = (state: LoveQuestState, elapsedMs: number): LoveQuestState => {
  if (state.stage !== "skirmish" || elapsedMs <= 0) return state;
  return { ...state, remainingMs: Math.max(0, state.remainingMs - elapsedMs) };
};

export const isLoveQuestExpired = (state: LoveQuestState) =>
  state.stage === "skirmish" && state.remainingMs <= 0;

export const formatLoveQuestTime = (ms: number) => {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return hours > 0
    ? `${hours}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`
    : `${minutes}:${String(seconds).padStart(2, "0")}`;
};

export const formatLoveQuestLimit = (minutes: number) =>
  minutes >= 60 ? `${minutes / 60} hour${minutes === 60 ? "" : "s"}` : `${minutes} minutes`;

/** The sole skirmish recruit always has an open path to Bond 10. */
export const prepareLoveSoulmate = <T extends Record<string, any>>(companion: T): T => ({
  ...companion,
  bondCap: 10,
  capLocked: false,
  compatibility: Math.max(5, companion.compatibility ?? 0),
  progressionRate: Math.max(1.5, companion.progressionRate ?? 1),
});

export const canRecruitDuringLoveQuest = (stage: LoveQuestStage) => stage === "succession";

export interface LoveOverture {
  kind: "date" | "quest" | "gift" | "romance";
  icon: string;
  title: string;
  narrative: string;
  bondGain: number;
}

const overtureTemplates = [
  { kind: "date" as const, icon: "🌙", title: "Moonlit Date", narrative: "You steal away for a moonlit walk, trading secrets until dawn." },
  { kind: "gift" as const, icon: "🎁", title: "Fated Gift", narrative: "You present a gift chosen around their smallest, most cherished habit." },
  { kind: "quest" as const, icon: "💘", title: "Together Against Fate", narrative: "A dangerous errand becomes an excuse to fight back-to-back and flirt between blows." },
  { kind: "romance" as const, icon: "🔥", title: "Unspoken Invitation", narrative: "A lingering touch and a wicked smile turn a quiet campsite into a private celebration." },
  { kind: "date" as const, icon: "🍷", title: "Midnight Supper", narrative: "You cook their favorite meal and linger over the last glass long after the candles gutter." },
  { kind: "gift" as const, icon: "📖", title: "Keepsake of You", narrative: "You inscribe a keepsake with a private joke only the two of you understand." },
];

export const rollLoveOverture = (
  companionName: string,
  questName: string,
  performanceGrade: number,
  timeLimitMinutes: number,
  random: () => number = Math.random,
): LoveOverture => {
  const template = overtureTemplates[Math.floor(random() * overtureTemplates.length)];
  // Short skirmishes compress romantic progress without changing longer campaigns.
  const compression = Math.max(1, Math.min(1.5, Math.sqrt(15 / Math.max(5, timeLimitMinutes))));
  const base = 0.25 + random() * 0.35 + Math.max(0, performanceGrade - 5) * 0.05;
  return {
    ...template,
    narrative: `${companionName}: ${template.narrative} The spark began during “${questName}.”`,
    bondGain: Number((base * compression).toFixed(2)),
  };
};

const classDestinies: Record<string, string> = {
  Warrior: "General", Mage: "Archmage", Rogue: "Shadowmaster", Ranger: "High Warden",
  Paladin: "High King", Necromancer: "Death Sovereign", Hacker: "Netrunner King",
  Scavenger: "Master Merchant", Monk: "Grandmaster", Protagonist: "Sovereign Protagonist",
  "Isekai Hero": "Otherworldly King", "Magical Girl/Boy": "Arcane Monarch",
  "Blood Knight": "Crimson Warlord", "Witch Hunter": "Grand Inquisitor", Inquisitor: "High Inquisitor",
  "Plague Doctor": "Royal Physician", "Grave Warden": "Eternal Warden", Hexblade: "Hex Sovereign",
  Oathbreaker: "Oathless King", "Shadow Dancer": "Master of Shadows", "Flesh Sculptor": "Grand Flesh Sculptor",
  "Soul Reaver": "Soul Emperor", Demonologist: "Infernal Hierophant", "Beast Tamer": "Beast King",
  "War Priest": "High Priest", "Eldritch Scholar": "Eldritch Savant", "Bone Singer": "Deathless Cantor",
};

export const getClassDestiny = (className: string) => ({
  title: classDestinies[className] || `Master ${className}`,
  fameRequired: DYNASTY_FAME_REQUIRED,
  levelRequired: DYNASTY_LEVEL_REQUIRED,
});

export const getDynastyProgress = (className: string, fame: number, level: number, heirs: number) => {
  const destiny = getClassDestiny(className);
  const fameReady = fame >= destiny.fameRequired;
  const levelReady = level >= destiny.levelRequired;
  const heirsReady = heirs >= DYNASTY_HEIR_GOAL;
  return { ...destiny, fameReady, levelReady, heirsReady, canRetire: fameReady && levelReady && heirsReady };
};

export const buildLoveQuestTimeoutLog = (heroName: string, soulmateName: string | null, overtures: number) => [
  "════════════════════════════════════════",
  "LOVEQUEST — TIME'S UP",
  "════════════════════════════════════════",
  `Hero: ${heroName}`,
  `Fated companion: ${soulmateName || "Never met"}`,
  `Romantic overtures: ${overtures}`,
  "The skirmish ended before a Bond 10 soul-bond could form.",
  "The save slot is now free for another attempt.",
].join("\n");
