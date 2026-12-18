import { describe, expect, it } from "vitest";
import { generateChild } from "./companionGenerator";
import { generateCharacter } from "./characterGenerator";
import { getHeirProgress, HeirPath, nextHeirRole } from "./heirGoals";
import { getDynastyProgress } from "./loveQuest";

const heirs = (count: number, heroRole: "mothered" | "fathered") => Array.from({ length: count }, () => ({ heroRole }));
describe("champion heir goals", () => {
  it.each([['Female', 'mothered'], ['Male', 'fathered']] as const)("%s champions need 50 matching heirs", (gender, role) => {
    expect(getHeirProgress(gender, "balanced", heirs(49, role)).ready).toBe(false);
    expect(getHeirProgress(gender, "balanced", heirs(50, role)).ready).toBe(true);
    expect(getHeirProgress(gender, "balanced", heirs(50, role === "mothered" ? "fathered" : "mothered")).ready).toBe(false);
  });
  it.each(['mothering', 'fathering', 'balanced'] as HeirPath[])("nonbinary %s paths work", path => {
    const children = [];
    for (let i = 0; i < 50; i++) children.push({ heroRole: nextHeirRole("Nonbinary", path, children) });
    const p = getHeirProgress("Nonbinary", path, children);
    expect(p.ready).toBe(true);
    expect(p.credited).toBe(50);
    expect(p.mothered).toBe(path === "balanced" ? 25 : path === "mothering" ? 50 : 0);
    expect(getHeirProgress("Nonbinary", path, children.slice(0, 49)).ready).toBe(false);
  });
  it("50 one-sided heirs cannot win a balanced Campaign or retire in Love Campaign", () => {
    const p = getHeirProgress("Nonbinary", "balanced", heirs(50, "mothered"));
    expect(p.ready).toBe(false);
    expect(getDynastyProgress("Mage", 1000, 20, p.credited).canRetire).toBe(false);
    const balanced = getHeirProgress("Nonbinary", "balanced", [...heirs(25, "mothered"), ...heirs(25, "fathered")]);
    expect(getDynastyProgress("Mage", 1000, 20, balanced.credited).canRetire).toBe(true);
  });
  it("credits old saves without discarding heirs", () => {
    expect(getHeirProgress("Female", "balanced", Array.from({ length: 50 }, () => ({}))).ready).toBe(true);
    expect(getHeirProgress("Nonbinary", "balanced", Array.from({ length: 50 }, () => ({}))).ready).toBe(true);
  });
  it("persists roles independently of partner and child gender", () => {
    const child = generateChild("Founder", "Elf", "Partner", "Dragon", "mothered");
    expect(JSON.parse(JSON.stringify(child)).heroRole).toBe("mothered");
  });
  it("generates all three champion genders", () => {
    const genders = new Set(Array.from({ length: 300 }, () => generateCharacter({ timeline: "Medieval" }).gender));
    expect([...genders].sort()).toEqual(["Female", "Male", "Nonbinary"]);
  });
});