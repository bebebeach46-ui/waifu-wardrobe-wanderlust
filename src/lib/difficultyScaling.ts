/** Basic stays the baseline; harder worlds offer tougher quests and greater renown. */
export const difficultyTier = (difficulty = 1) => Math.max(1, Math.min(6, Math.floor(difficulty) || 1));

export const questRankDifficultyBonus = (difficulty = 1) => Math.floor((difficultyTier(difficulty) - 1) / 2);

export const performanceDifficultyPenalty = (difficulty: number, rank: number) =>
  (difficultyTier(difficulty) - 1) * (3 + Math.max(1, Math.min(10, rank)) * 0.6);

export const scaleQuestFame = (fame: number, difficulty: number, rank: number) => {
  const difficultyMultiplier = 1 + (difficultyTier(difficulty) - 1) * 0.25;
  const rankMultiplier = 1 + (Math.max(1, Math.min(10, rank)) - 1) * 0.1;
  // Failures carry greater infamy too; never round a nonzero result down to zero.
  return Math.sign(fame) * Math.ceil(Math.abs(fame) * difficultyMultiplier * rankMultiplier);
};