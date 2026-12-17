/** Hidden during play; only Campaign death morgues may confirm a Randoma. */
export interface RandomaMask {
  sincerity: number;
  clue?: string;
}

export interface RandomaAttention {
  fame: number;
  recentGrades?: number[];
  zonesVisited?: number;
  wealth?: number;
  level?: number;
  heroClass?: string;
  companions?: { relationship?: number; class?: string }[];
}

const clamp = (n: number, low: number, high: number) => Math.max(low, Math.min(high, n));

/** Chance per recruit, not a guarantee or a separate forced recruitment. */
export function randomaAttractionChance(difficulty: number, context: RandomaAttention): number {
  if (difficulty !== 6) return 0;
  const grades = context.recentGrades || [];
  const average = grades.length ? grades.reduce((a, b) => a + b, 0) / grades.length : 0;
  const party = context.companions || [];
  const classAttention = /mage|priest|paladin|inquisitor|scholar|merchant|warrior|reaver/i.test(context.heroClass || '') ? 0.015 : 0.005;
  return Math.min(0.65, 0.025 + clamp(context.fame, 0, 1500) * 0.0002
    + clamp(average, 0, 10) * 0.006 + clamp(context.zonesVisited || 0, 0, 50) * 0.002
    + Math.log10(1 + Math.max(0, context.wealth || 0)) * 0.015
    + clamp((context.level || 1) - 1, 0, 50) * 0.002 + classAttention
    + Math.min(0.06, party.length * 0.004 + party.filter(c => Math.abs(c.relationship || 0) >= 8).length * 0.008
      + new Set(party.map(c => c.class).filter(Boolean)).size * 0.002));
}

/** Every generated species/class can be a disguise; the outward bond can be any rank. */
export function disguiseRandoma<T extends { relationship: number; bondCap?: number; capLocked?: boolean; progressionRate?: number }>(
  companion: T, difficulty: number, context: RandomaAttention, random = Math.random,
): T & { randoma?: RandomaMask } {
  if (difficulty !== 6 || random() >= randomaAttractionChance(difficulty, context)) return companion;
  return { ...companion, relationship: Math.floor(random() * 21) - 10, bondCap: 10, capLocked: false,
    progressionRate: Math.max(0.6, companion.progressionRate || 1), randoma: { sincerity: 0.15 + random() * 0.5 } };
}

export interface RandomaBondEvent {
  mask?: RandomaMask;
  bondDelta: number;
  narrative?: string;
}

/** Positive attention builds real trust. Even ordinary companions get misleading clues. */
export function resolveRandomaBond(companion: {
  name: string; relationship: number; questsSinceInteraction?: number; randoma?: RandomaMask;
}, grade: number, random = Math.random): RandomaBondEvent {
  const mask = companion.randoma;
  const attentive = (companion.questsSinceInteraction || 0) < 6;
  const sincerity = mask ? clamp(mask.sincerity + (grade >= 7 ? 0.035 : grade <= 2 ? -0.05 : 0)
    + (attentive ? 0.01 : -0.025), 0, 1) : 0;
  const bondDelta = mask ? (random() - 0.5) * (1 - sincerity) * 1.6 : 0;
  const nextMask = mask ? { ...mask, sincerity } : undefined;
  if (random() >= 0.08) return { mask: nextMask, bondDelta };
  const positive = companion.relationship >= 5 && (!mask || random() < sincerity);
  const negative = companion.relationship <= -5;
  const clues = positive ? [
    `${companion.name} remembers a promise nobody else heard. The tenderness feels real; the impossible memory does not.`,
    `${companion.name} guards your sleep, though their shadow faces the wrong way. Love or a patient disguise?`,
  ] : negative ? [
    `${companion.name}'s smile outlasts the face wearing it. A knife is missing; suspicion proves nothing.`,
    `${companion.name} knows your weakest guard. Their venom could be ordinary hatred—or something wearing it.`,
  ] : [
    `${companion.name}'s reflection hesitates. Bad lantern oil, a trick of fatigue, or a borrowed face?`,
    `${companion.name} answers to a stranger's name, then laughs it off. Even friends have secrets.`,
  ];
  const narrative = clues[Math.min(clues.length - 1, Math.floor(random() * clues.length))];
  return { mask: nextMask ? { ...nextMask, clue: narrative } : undefined, bondDelta, narrative };
}

export function randomaPlotMultiplier(companion: { relationship: number; randoma?: RandomaMask }): number {
  return companion.randoma && companion.relationship <= -5 ? 1 + (1 - companion.randoma.sincerity) * 0.75 : 1;
}

export interface RandomaRecord {
  name: string;
  race?: string;
  class?: string;
  relationship: number;
}

/** Explicitly gated so victories, Perpetual and LoveQuest retain uncertainty. */
export function buildRandomaMorgue(mode: string, kind: string, records: RandomaRecord[],
  killer?: string | null, saves: Record<string, number> = {}): string {
  if (mode !== "campaign" || kind !== "death" || !records.length) return "";
  return "\n\nR — RANDOMA REVEALED AFTER THE FALL\n" + records.map(c => {
    const actions = [c.name === killer ? "Fatal nemesis plot" : "",
      saves[c.name] ? `Foiled ${saves[c.name]} hostile plots` : ""].filter(Boolean);
    return `R ${c.name} (${c.race || "Unknown species"}${c.class ? ` ${c.class}` : ""}, bond ${c.relationship})` +
      (actions.length ? ` — ${actions.join("; ")}` : " — Walked among your companions; no fatal plot attributed.");
  }).join("\n");
}