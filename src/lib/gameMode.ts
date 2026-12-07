/** Perpetual: endless lineage. Campaign: real death and 50 heirs. LoveQuest: timed soulmate skirmish, then a dynasty campaign. */
export type GameMode = "perpetual" | "campaign" | "lovequest";

export const CAMPAIGN_HEIR_GOAL = 50;

export const getGameMode = (world: any): GameMode =>
  world?.gameMode === "campaign" || world?.gameMode === "lovequest" ? world.gameMode : "perpetual";
