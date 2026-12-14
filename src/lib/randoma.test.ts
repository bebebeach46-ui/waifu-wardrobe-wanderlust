import { describe, expect, it } from 'vitest';
import { disguiseRandoma, randomaAttractionChance, randomaPlotMultiplier, resolveRandomaBond } from './randoma';
import { calculateEffectDuration } from './statusEffectGenerator';
import { computeQuestRisk } from './questRisk';
import { generateCompanion } from './companionGenerator';

const recruit = { name: 'A stranger', race: 'Lamia', class: 'Cook', gender: 'Male', relationship: 1, bondCap: 1, capLocked: true, progressionRate: 1 };
const context = { fame: 0, level: 1 };

describe('CURSED and the Randoma', () => {
  it('leaves all five existing difficulties free of Randoma', () => {
    for (let difficulty = 1; difficulty <= 5; difficulty++) {
      expect(randomaAttractionChance(difficulty, { fame: 99999 })).toBe(0);
      expect(disguiseRandoma(recruit, difficulty, context, () => 0)).toBe(recruit);
    }
  });
  it('never guarantees a recruit is Randoma, even at maximum attention', () => {
    const rich = { fame: 100000, level: 100, zonesVisited: 100, wealth: 1e12, recentGrades: [10], heroClass: 'Archmage' };
    expect(randomaAttractionChance(6, rich)).toBeLessThan(1);
    expect(disguiseRandoma(recruit, 6, rich, () => 0.99)).toBe(recruit);
  });
  it.each([
    { fame: 100 }, { recentGrades: [8, 9] }, { zonesVisited: 10 }, { wealth: 1000 },
    { level: 20 }, { heroClass: 'Mage' }, { companions: [{ relationship: 10, class: 'Cook' }] },
  ])('uses each stated attraction factor: %j', factor => {
    expect(randomaAttractionChance(6, { ...context, ...factor })).toBeGreaterThan(randomaAttractionChance(6, context));
  });
  it('can wear any generated species, class, gender, and bond rank', () => {
    for (let rank = -10; rank <= 10; rank++) {
      const rolls = [0, (rank + 10 + 0.25) / 21, 0.5];
      const masked = disguiseRandoma(recruit, 6, context, () => rolls.shift()!);
      expect(masked.relationship).toBe(rank);
      expect(masked.bondCap).toBe(10);
      expect(masked.capLocked).toBe(false);
      expect(masked.race).toBe('Lamia');
      expect(masked.class).toBe('Cook');
      expect(masked.gender).toBe('Male');
    }
  });
  it('allows good performance and attention to develop genuine trust', () => {
    const event = resolveRandomaBond({ name: 'A', relationship: 4, randoma: { sincerity: 0.4 } }, 8, () => 0.9);
    expect(event.mask!.sincerity).toBeCloseTo(0.445);
    expect(event.bondDelta).toBeGreaterThan(0);
  });
  it('poor performance and neglect damage trust', () => {
    const event = resolveRandomaBond({ name: 'A', relationship: -8, questsSinceInteraction: 10, randoma: { sincerity: 0.4 } }, 0, () => 0.1);
    expect(event.mask!.sincerity).toBeCloseTo(0.325);
    expect(event.bondDelta).toBeLessThan(0);
  });
  it('gives ordinary companions misleading clues too, never a confirmed identity', () => {
    const event = resolveRandomaBond({ name: 'A', relationship: 10 }, 8, () => 0);
    expect(event.narrative).toContain('impossible memory');
    expect(event.mask).toBeUndefined();
    expect(event.narrative).not.toContain('is a Randoma');
  });
  it('hostile masks intensify plots but genuine soulmates do not', () => {
    expect(randomaPlotMultiplier({ relationship: -10, randoma: { sincerity: 0 } })).toBe(1.75);
    expect(randomaPlotMultiplier({ relationship: 10, randoma: { sincerity: 0 } })).toBe(1);
    expect(randomaPlotMultiplier({ relationship: -10 })).toBe(1);
  });
  it('keeps masked state and ambiguous clues across save serialization', () => {
    const masked = disguiseRandoma(recruit, 6, context, () => 0);
    expect(JSON.parse(JSON.stringify(masked))).toEqual(masked);
  });
  it('CURSED has real death risk above Impossible, not a zero fallback', () => {
    const risk = { level: 20, questsCompleted: 20, areaDanger: 0, companions: [] };
    expect(computeQuestRisk({ ...risk, difficulty: 6 }).deathChance).toBeGreaterThan(computeQuestRisk({ ...risk, difficulty: 5 }).deathChance);
  });
  it('the real recruitment path assigns masks without changing ordinary recruits', () => {
    const roll = vi.spyOn(Math, 'random').mockReturnValue(0);
    try {
      const masked = generateCompanion({ difficulty: 6 });
      expect(masked.randoma).toBeDefined();
      expect(masked.relationship).toBe(-10);
      expect(masked.relationshipName).toBe('Nemesis');
      const ordinary = generateCompanion({ difficulty: 5 });
      expect(ordinary.randoma).toBeUndefined();
      expect(ordinary.relationshipName).toBe('Stranger');
    } finally { roll.mockRestore(); }
  });
  it('a hostile mask increases danger while the first five difficulties remain unchanged', () => {
    const enemy = { ...recruit, relationship: -10 };
    const masked = { ...enemy, randoma: { sincerity: 0 } };
    const options = { level: 20, questsCompleted: 20, areaDanger: 13 };
    expect(computeQuestRisk({ ...options, difficulty: 6, companions: [masked] }).companionPlot)
      .toBeGreaterThan(computeQuestRisk({ ...options, difficulty: 6, companions: [enemy] }).companionPlot);
    expect(computeQuestRisk({ ...options, difficulty: 5, companions: [masked] }).companionPlot)
      .toBe(computeQuestRisk({ ...options, difficulty: 5, companions: [enemy] }).companionPlot);
  });
  it('CURSED shortens buffs and prolongs debuffs beyond Impossible', () => {
    expect(calculateEffectDuration('good', 6)).toBeLessThan(calculateEffectDuration('good', 5));
    expect(calculateEffectDuration('bad', 6)).toBeGreaterThan(calculateEffectDuration('bad', 5));
  });
});