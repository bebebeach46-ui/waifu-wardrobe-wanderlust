import { useState, useEffect, useCallback, useRef } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { ChevronLeft, Save, Heart, Skull, Sparkles, Shield, Cloud, Hammer, TrendingUp, Crown, ShoppingCart, BookOpen, Star, Map, Compass, Eye, EyeOff } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Shop } from "@/components/Shop";
import AsciiMap from "@/components/AsciiMap";
import { ShopItem } from "@/lib/shopGenerator";
import { CodexComponent } from "@/components/Codex";
import { createEmptyCodex, addDiscovery, Codex, generateLoreEntry } from "@/lib/codexSystem";
import { useToast } from "@/hooks/use-toast";
import { generateCharacter, rollForNewSkill, rollForNewSpell, rollForEquipmentUnlock, getClassConfig } from "@/lib/characterGenerator";
import { generateQuest, Quest, rollQuestPerformance, QuestPerformanceGrade, getFameTitle, performanceGrades } from "@/lib/questGenerator";
import { generateCompanion, getRelationshipName, calculateCompatibility, getBondLevelCap, generateMilestone, generateChild, RelationshipMilestone, ChildInfo, generateCompanionAge, calculateRelationshipDelta, isCompanionThreat, calculateGiftEffectiveness, giftPreferenceMap, rollForApologyEvent, rollForRepairQuest, calculateRepairQuestReward, RepairQuest, ACTIVE_COMPANION_SLOTS, RESERVE_COMPANION_SLOTS, HEIR_SLOTS, MAX_BOND_10_COMPANIONS, tickCompanionAge, applyMoodDrift, tryBondCapBreakthrough } from "@/lib/companionGenerator";
import { calculatePartyBondBonuses, calculatePartyBondMaluses, rollDevotionEvents, rollSabotageEvents, tickRivalries, inferCompanionRole, getRoleIcon, getRivalryRewardBonuses, getBondColor, Rivalry } from "@/lib/companionBondBonuses";
import { sumDevotion, sumRivalry, healWorstWound } from "@/lib/devotionTotals";
import { useDeathRecord } from "@/hooks/useDeathRecord";
import { ageRoster, DEATH_CAUSE_ICON, DEATH_CAUSE_TITLE } from "@/lib/companionAging";
import { applyQuestExp, applyBulkExp, nextExpToNext } from "@/lib/leveling";
import { sumSabotage } from "@/lib/sabotageTotals";
import { calculateAffinityGains, CompanionEncounterState, initializeEncounterState, updateEncounterState, completeEncounter, getTopAffinities, EncounterPreference } from "@/lib/companionEncounterSystem";
import RelationshipGraph, { BondSnapshot } from "@/components/RelationshipGraph";
import { generateShopName } from "@/lib/skillGenerator";
import { generateSummon } from "@/lib/summonGenerator";
import { getRandomStatusEffect, StatusEffect, tickStatusEffects, createPermanentEffect, canCurePermanentEffect } from "@/lib/statusEffectGenerator";
import { generateEventLog, Event } from "@/lib/eventLogGenerator";
import { generateDeity, getRandomAlignment, shiftAlignment, getAlignmentCompatibility, Alignment } from "@/lib/deityGenerator";
import { getRandomWeather, weatherRequiresRest, Weather } from "@/lib/weatherGenerator";
import { getRandomGatheringActivity, getRandomCraftingActivity, shouldGatherMaterials, shouldCraft, Material } from "@/lib/materialsGenerator";
import { generateRankedSkills, gainSkillExperience, RankedSkill } from "@/lib/skillRankGenerator";
import { checkEarlyDeath, checkRichRetirement, checkLegendaryFate, checkLineageLegendary, getNormalDeath, FateOutcome } from "@/lib/fateGenerator";
import { trackActivity, trackMonsterKill, trackCombatLog, generateActivitySummary, generateMonstersKilledLog, ActivityLog, MonsterKill, CombatLog } from "@/lib/activityTracker";
import { generateRandomDeathCause, generateEpitaph, DeathCause } from "@/lib/deathCauseGenerator";
import { getMonsterByRank, rollForShard, getShardsNeededForSummon, canSummon } from "@/lib/monsterRankSystem";
import { Wound, rollForWound, healWounds, calculatePainPenalty, calculateBleedingDamage, generateWoundSummary, getWoundIcon, getDamageTypeFromMonster, formatWound, getPermanentCondition } from "@/lib/woundSystem";
import { checkCriticalHit, calculateAttack } from "@/lib/combatSystem";
import { generateDeathNarrative, formatLastBattleActions, generateFinalMomentsSection } from "@/lib/deathNarrativeGenerator";
import { TravelState, initializeTravelState, shouldChangeArea, travelToNewArea, getDirectionIcon, getRegionDangerColor, generateMapOverlay, getMapTileIcon, getAreaEffects, getFeatureData, getFeatureEffectColor, getFeatureEffectBg } from "@/lib/locationSystem";
import { EventTicker, TickerEvent, createLegendaryEvent } from "@/components/EventTicker";
import { generateChampion, resolveChampionEncounter, getChampionSlayerTitle } from "@/lib/championSystem";
import { getResolutionCapabilities, rollThreatResolutions, methodLabel } from "@/lib/threatResolutionSystem";
import { loadSettings } from "@/lib/gameSettings";
import BondInterludeOverlay from "@/components/BondInterlude";
import CampaignProgress, { RunStats, EMPTY_RUN_STATS, buildCampaignSummary } from "@/components/CampaignProgress";
import { generateBondInterlude, BondInterlude as BondInterludeScene } from "@/lib/bondInterludeGenerator";
import { Companion } from "@/lib/companionGenerator";
import { WorldData, Summon, ActiveEffect } from "@/lib/gameTypes";
import { useThrottledToast } from "@/hooks/useThrottledToast";
import { useGameSave } from "@/hooks/useGameSave";
import { applyPartyWoundModifiers } from "@/lib/woundModifiers";
import { computeQuestRisk } from "@/lib/questRisk";
import { useWorldTimers } from "@/hooks/useWorldTimers";
import { useCompanionRoster } from "@/hooks/useCompanionRoster";
import { computeOfflineProgress } from "@/lib/offlineProgress";
import { resolveRandomaBond, RandomaBondEvent, RandomaRecord, buildRandomaMorgue } from "@/lib/randoma";
import { getHeirProgress, nextHeirRole, HeirPath } from "@/lib/heirGoals";
import HeirGoalPanel from "@/components/HeirGoalPanel";
import { scaleQuestFame } from "@/lib/difficultyScaling";
import { getGameMode, CAMPAIGN_HEIR_GOAL } from "@/lib/gameMode";
import { loadMorgueExport, morgueFileName, downloadMorgue, saveMorgueAs } from "@/lib/morgueExport";
import LoveQuestPanel from "@/components/LoveQuestPanel";
import LoveQuestCelebration from "@/components/LoveQuestCelebration";
import {
  advanceLoveQuestClock, buildLoveQuestTimeoutLog, canRecruitDuringLoveQuest, createLoveQuestState,
  DYNASTY_HEIR_GOAL, getClassDestiny, getDynastyProgress, LoveQuestState,
  prepareLoveSoulmate, rollLoveOverture,
} from "@/lib/loveQuest";
import { supabase } from "@/integrations/supabase/client";


interface GameScreenProps {
  worldData: WorldData;
  saveSlot: number;
  onBack: () => void;
}

const GameScreen = ({ worldData, saveSlot, onBack }: GameScreenProps) => {
  const [userSettings] = useState(() => loadSettings());
  // Respects the pop-up preference AND throttles routine chatter (see hook).
  const toast = useThrottledToast(userSettings.showNotifications);

  
  // Load save data if it exists
  const loadSaveData = () => {
    const saveData = localStorage.getItem(`quest-idle-slot-${saveSlot}`);
    if (saveData) {
      try {
        return JSON.parse(saveData);
      } catch (e) {
        console.error("Failed to load save data:", e);
        return null;
      }
    }
    return null;
  };
  
  const savedData = loadSaveData();
  
  const { isDead, deathLog, fateOutcome, deathCause, fatalWound, setIsDead, setDeathLog, setFateOutcome, setDeathCause, setFatalWound, clearDeathCause, resetDeath } = useDeathRecord();
  const deathCauseRecord = deathCause;
  const fatalWoundRecord = fatalWound;
  const gameMode = getGameMode(worldData);
  const isLoveQuest = gameMode === "lovequest";
  const [runEnd, setRunEnd] = useState<"death" | "victory" | "timeout" | null>(null);
  const victoryRef = useRef<() => void>(() => {});
  const loveQuestTimeoutRef = useRef<() => void>(() => {});
  const soulmateVictoryRef = useRef(false);
  const [loveQuest, setLoveQuest] = useState<LoveQuestState>(() => ({
    ...createLoveQuestState(worldData.loveQuestMinutes),
    ...(savedData?.loveQuest || {}),
    soulmateName: savedData?.loveQuest?.soulmateName || (isLoveQuest ? savedData?.companions?.[0]?.name || null : null),
  }));
  const loveQuestRef = useRef(loveQuest);
  loveQuestRef.current = loveQuest;
  const [loveCelebration, setLoveCelebration] = useState<"soulmate" | "dynasty" | null>(null);
  const [character, setCharacter] = useState(() => savedData?.character || generateCharacter(worldData));
  const [travelState, setTravelState] = useState<TravelState>(() => savedData?.travelState || initializeTravelState(worldData, 1));
  const [currentQuest, setCurrentQuest] = useState<Quest>(() => savedData?.currentQuest || generateQuest(worldData, 1, savedData?.travelState, 0));
  const [fame, setFame] = useState<number>(() => savedData?.fame || 0);
  const [runStats, setRunStats] = useState<RunStats>(() => ({ ...EMPTY_RUN_STATS, ...(savedData?.runStats || {}) }));
  const [killerName, setKillerName] = useState<string | null>(null);
  useEffect(() => { setRunStats(r => fame > r.peakFame ? { ...r, peakFame: fame } : r); }, [fame]);
  // Rolling record of recent quest grades — shapes what kind of recruits the hero attracts
  const [recentGrades, setRecentGrades] = useState<number[]>(() => savedData?.recentGrades || []);
  const [lastPerformance, setLastPerformance] = useState<QuestPerformanceGrade | null>(null);

  const [questProgress, setQuestProgress] = useState(0);
  const [showMap, setShowMap] = useState(false);
  const [simplifiedMode, setSimplifiedMode] = useState(() =>
    savedData?.simplifiedMode ?? userSettings.simplifiedByDefault
  );

  const [companions, setCompanions] = useState<Companion[]>(() => {
    const savedCompanions: Companion[] = savedData?.companions || [];
    return isLoveQuest && loveQuest.stage !== "succession" && savedCompanions[0]
      ? [prepareLoveSoulmate(savedCompanions[0])]
      : savedCompanions;
  });
  const [treasure, setTreasure] = useState(savedData?.treasure || 0);
  const [shopName] = useState(savedData?.shopName || generateShopName());
  const [hasOffspring, setHasOffspring] = useState(savedData?.hasOffspring || false);
  const [offspringData, setOffspringData] = useState<ChildInfo | null>(savedData?.offspringData || null);
  const [children, setChildren] = useState<ChildInfo[]>(() => savedData?.children || []);
  const [heirPath, setHeirPath] = useState<HeirPath>(() => savedData?.heirPath || "balanced");
  const heirPathRef = useRef(heirPath);
  heirPathRef.current = heirPath;
  const heirProgress = getHeirProgress(character.gender, heirPath, children);
  const randomaHistoryRef = useRef<RandomaRecord[]>(savedData?.randomaHistory || []);
  const rememberedRandoma = new globalThis.Map(randomaHistoryRef.current.map(c => [c.name, c]));
  for (const c of companions) {
    if (c.randoma) rememberedRandoma.set(c.name, { name: c.name, race: c.race, class: c.class, relationship: c.relationship });
  }
  randomaHistoryRef.current = [...rememberedRandoma.values()];
  const [romanceDiary, setRomanceDiary] = useState<RelationshipMilestone[]>(() => savedData?.romanceDiary || []);
  const [interludeQueue, setInterludeQueue] = useState<BondInterludeScene[]>([]);
  const [married, setMarried] = useState<any>(savedData?.married || null);
  const [statusEffects, setStatusEffects] = useState<StatusEffect[]>(() => savedData?.statusEffects || []);
  const [summons, setSummons] = useState<Summon[]>(() => savedData?.summons || []);
  const [eventLog, setEventLog] = useState<Event[]>(() => savedData?.eventLog || []);
  const [deity, setDeity] = useState(() => savedData?.deity || generateDeity());
  const [alignment, setAlignment] = useState<Alignment>(() => savedData?.alignment || getRandomAlignment());
  const [weather, setWeather] = useState<Weather>(() => savedData?.weather || getRandomWeather());
  const [materials, setMaterials] = useState<Material[]>(() => savedData?.materials || []);
  const [lifeSkills, setLifeSkills] = useState<RankedSkill[]>(() => savedData?.lifeSkills || generateRankedSkills(3));
  const [activities, setActivities] = useState<ActivityLog[]>(() => savedData?.activities || []);
  const [monstersKilled, setMonstersKilled] = useState<MonsterKill[]>(() => savedData?.monstersKilled || []);
  const [combatLog, setCombatLog] = useState<CombatLog[]>(() => savedData?.combatLog || []);
  const [lastEncounter, setLastEncounter] = useState<{ monsterName: string; monsterRank: number } | null>(null);
  const [wounds, setWounds] = useState<Wound[]>(() => savedData?.wounds || []);
  const [isShopOpen, setIsShopOpen] = useState(false);
  const [isCodexOpen, setIsCodexOpen] = useState(false);
  const [activeEffects, setActiveEffects] = useState<ActiveEffect[]>(() => savedData?.activeEffects || []);
  const [codex, setCodex] = useState<Codex>(() => savedData?.codex || createEmptyCodex());
  const [encounterState, setEncounterState] = useState<CompanionEncounterState>(() => savedData?.encounterState || initializeEncounterState());
  const [legendaryEvents, setLegendaryEvents] = useState<TickerEvent[]>([]);
  const [activeRepairQuest, setActiveRepairQuest] = useState<RepairQuest | null>(() => savedData?.activeRepairQuest || null);
  const [championsDefeated, setChampionsDefeated] = useState<number>(() => savedData?.championsDefeated || 0);
  const [reserveCompanions, setReserveCompanions] = useState<Companion[]>(() =>
    isLoveQuest && loveQuest.stage !== "succession" ? [] : savedData?.reserveCompanions || []
  );
  for (const c of reserveCompanions) {
    if (c.randoma) rememberedRandoma.set(c.name, { name: c.name, race: c.race, class: c.class, relationship: c.relationship });
  }
  randomaHistoryRef.current = [...rememberedRandoma.values()];
  const [uniqueHeirMothers, setUniqueHeirMothers] = useState<string[]>(() => savedData?.uniqueHeirMothers || []);
  const [favoriteCompanionName, setFavoriteCompanionName] = useState<string | null>(() => savedData?.favoriteCompanionName || null);
  const [rivalries, setRivalries] = useState<Rivalry[]>(() => savedData?.rivalries || []);
  const [bondHistory, setBondHistory] = useState<BondSnapshot[]>(() => savedData?.bondHistory || []);
  const [stats, setStats] = useState(savedData?.stats || {
    level: 1,
    exp: 0,
    expToNext: 100,
    gold: 0,
    questsCompleted: 0,
    enemiesDefeated: 0,
    treasureFound: 0,
    shards: 0,
    generation: 1,
    totalDeaths: 0
  });
  
  // Offline progress: fast-forward the quests completed while the tab was closed.
  useEffect(() => {
    if (isLoveQuest && loveQuest.stage !== "succession") return;
    const offline = computeOfflineProgress(savedData);
    if (!offline) return;
    setStats((s: typeof stats) => {
      const { level, exp, expToNext } = applyBulkExp(s.level, s.exp + offline.exp, s.expToNext);
      return { ...s, level, exp, expToNext, gold: s.gold + offline.gold, questsCompleted: s.questsCompleted + offline.quests };
    });
    toast({ title: "Welcome back!", description: offline.summary, important: true, duration: 8000 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Companion migration + reserve → active promotion.
  useCompanionRoster({ companions, reserveCompanions, setCompanions, setReserveCompanions, character, lifeSkills, fame, toast });

  // Migrate old quests to have rank property
  useEffect(() => {
    if (currentQuest && (!currentQuest.rank || !currentQuest.fullTitle)) {
      setCurrentQuest(generateQuest(worldData, stats.level, travelState, fame));
    }
  }, []);

  // Migrate old saves to have encounter state
  useEffect(() => {
    if (!encounterState || !encounterState.affinity || Object.keys(encounterState.affinity).length === 0) {
      setEncounterState(initializeEncounterState());
    }
  }, []);

  // Track initial character data in codex
  useEffect(() => {
    if (!savedData?.codex) {
      // Track initial equipment
      Object.entries(character.equipment).forEach(([slot, item]) => {
        setCodex(prev => addDiscovery(prev, 'item', `${slot}_${item}`, 
          item as string, 
          `${slot} equipment`,
          { slot, type: 'equipment' }
        ));
      });

      // Track initial spells
      character.spells.forEach((spell: string) => {
        setCodex(prev => addDiscovery(prev, 'spell', spell, spell, 
          `Spell learned from starting class`,
          { source: 'character_creation' }
        ));
      });

      // Track initial skills
      character.skills.forEach((skill: string) => {
        setCodex(prev => addDiscovery(prev, 'skill', skill, skill, 
          `Skill learned from starting class`,
          { source: 'character_creation' }
        ));
      });
    }
  }, []); // Only run once on mount

  // World events + buff expiry timers.
  useWorldTimers({ isDead, worldData, setEventLog, setCodex, setActiveEffects, toast });

  // Latest-state bundle for the quest tick. The interval below is created once
  // per run, so it must read state from here instead of its closure — this
  // fixes the stale-closure bug where quests resolved with outdated companions,
  // stats or wounds and the interval was torn down/recreated on every change.
  const tickStateRef = useRef({ stats, companions, treasure, married, statusEffects, activeEffects, travelState, character, currentQuest, wounds, fame, rivalries, reserveCompanions, recentGrades, lifeSkills, alignment, championsDefeated, children, activeRepairQuest, deity, uniqueHeirMothers, encounterState, favoriteCompanionName, codex, loveQuest, runStats, handleDeath: () => {} });
  tickStateRef.current = { stats, companions, treasure, married, statusEffects, activeEffects, travelState, character, currentQuest, wounds, fame, rivalries, reserveCompanions, recentGrades, lifeSkills, alignment, championsDefeated, children, activeRepairQuest, deity, uniqueHeirMothers, encounterState, favoriteCompanionName, codex, loveQuest, runStats, handleDeath: () => handleDeathRef.current() };
  const handleDeathRef = useRef<(cause?: DeathCause, wound?: Wound, killer?: string) => void>(() => {});
  const questProgressRef = useRef(0);
  questProgressRef.current = questProgress;

  // LoveQuest uses active-play time only: leaving this screen or hiding the tab pauses it.
  useEffect(() => {
    if (!isLoveQuest || isDead) return;
    let lastTick = Date.now();
    const timer = setInterval(() => {
      const now = Date.now();
      const elapsed = now - lastTick;
      lastTick = now;
      if (document.visibilityState !== "visible") return;
      const current = loveQuestRef.current;
      if (current.stage !== "skirmish") return;
      const next = advanceLoveQuestClock(current, elapsed);
      loveQuestRef.current = next;
      setLoveQuest(next);
      if (next.remainingMs <= 0) loveQuestTimeoutRef.current();
    }, 1000);
    return () => clearInterval(timer);
  }, [isLoveQuest, isDead]);

  useEffect(() => {
    if (isDead) return;
    
    const interval = setInterval(() => {
      const nextProgress = (() => {
        const prev = questProgressRef.current;
        if (prev >= 100) {
          const { stats, companions, treasure, married, statusEffects, activeEffects, travelState, character, currentQuest, wounds, fame, rivalries, reserveCompanions, recentGrades, lifeSkills, alignment, championsDefeated, children, activeRepairQuest, deity, uniqueHeirMothers, encounterState, favoriteCompanionName, codex, loveQuest, runStats, handleDeath } = tickStateRef.current;
          // Game-over fates removed — the hero's saga is a perpetual motion machine.
          // Any dramatic "fate" rolls are logged as historical flavor instead of ending the run.
          
          const gameDifficulty = worldData.difficulty || 2;

          // Death chance from difficulty/level/quest count + hostile companions in dangerous areas
          const risk = computeQuestRisk({
            difficulty: gameDifficulty,
            level: stats.level,
            questsCompleted: stats.questsCompleted,
            areaDanger: (travelState?.currentRegion?.dangerLevel ?? 0) + (travelState?.currentArea?.dangerModifier ?? 0),
            companions,
          });
          const { companionPlot, topThreat, topThreatBonus } = risk;
          let deathChance = risk.deathChance;

          // === BOND MALUSES (passive sabotage from negative bonds) ===
          // Nemesis (bond -10) companions add a FLAT death-chance contribution
          // even in calm regions, scaled up by neglect (questsSinceInteraction).
          const partyMaluses = calculatePartyBondMaluses(companions);
          deathChance += partyMaluses.bonusDeathChance;

          // === SABOTAGE EVENTS — role-flavored counterpart to devotion ===
          // Rolled EARLY so enemyDamageMult / addWoundSeverity can apply to this quest's wounds.
          const { events: sabotageEvents, neutralized: neutralizedPlots } = rollSabotageEvents(companions);
          const sab = sumSabotage(sabotageEvents);
          const sabotagePerfPenalty = sab.perfPenalty;
          const sabotageFameLoss = sab.fameLoss;
          const sabotageGoldLoss = sab.goldLoss;
          const sabotageAddSeverity = sab.addSeverity;
          const sabotagePoison = sab.poison;

          // Bond-10 loyalists intercepted hostile plots — narrate the saves
          for (const np of neutralizedPlots) {
            setRunStats(r => ({ ...r, saves: { ...r.saves, [np.interceptorName]: (r.saves[np.interceptorName] || 0) + 1 } }));
            toast({
              title: `${np.icon} ${np.title}`,
              description: <span className="text-stat-increase">{np.interceptorName} {np.narrative}</span>,
              duration: 5000,
            });
            setActivities(prev => trackActivity(prev, "relationship",
              `${np.icon} ${np.interceptorName} neutralized ${np.saboteurName}'s plot — ${np.narrative}`));
          }

          for (const ev of sabotageEvents) {
            toast({
              title: `${ev.icon} ${ev.title}`,
              description: <span className="text-stat-decrease">{ev.companionName} {ev.narrative}</span>,
              variant: "destructive",
              duration: 5000,
            });
            setActivities(prev => trackActivity(prev, "relationship",
              `${ev.icon} ${ev.companionName} ${ev.narrative}`));
          }
          // Apply role-poison: inflict Poisoned status if rolled (sabotage event OR passive poisonChance)
          const poisonRolled = sabotagePoison || (Math.random() < (partyMaluses?.poisonChance || 0));
          if (poisonRolled) {
            setStatusEffects(prev => {
              if (prev.some(e => e.name === "Poisoned")) return prev;
              return [...prev, {
                name: "Poisoned",
                type: "bad",
                description: "Tainted by a hostile companion's hand",
                icon: "☠️",
                duration: 6,
              }];
            });
          }

          // === COMPANION BOND BONUSES (passive support from positive bonds) ===
          const baseBonuses = calculatePartyBondBonuses(companions);
          // Layer in persistent rivalry-winner rewards (winner's class echoes forever)
          const rivalryRewards = getRivalryRewardBonuses(rivalries);
          const partyBonuses = {
            ...baseBonuses,
            questPerformanceMult: baseBonuses.questPerformanceMult + rivalryRewards.questPerformanceMult,
            woundSeverityReduction: baseBonuses.woundSeverityReduction + rivalryRewards.woundSeverityReduction,
            goldMult: baseBonuses.goldMult + rivalryRewards.goldMult,
            flatFameBonus: baseBonuses.flatFameBonus + rivalryRewards.flatFameBonus,
            critBonus: baseBonuses.critBonus + rivalryRewards.critBonus,
          };
          
          // Generate monster with rank system (needed for death cause even if we die)
          const monster = getMonsterByRank(stats.level);
          const monsterName = monster.name;
          
          // Track last encounter for death cause
          setLastEncounter({ monsterName, monsterRank: monster.rank.rank });
          
          // Random normal death check
          if (Math.random() < deathChance) {
            const activeStatus = statusEffects.length > 0 ? statusEffects[0].name : undefined;

            // Was this death caused by a hostile companion's plot?
            // Combine area-danger plot (companionPlot) AND nemesis sabotage (bonusDeathChance)
            const totalCompanionPlot = companionPlot + partyMaluses.bonusDeathChance;
            const plotShare = deathChance > 0 ? totalCompanionPlot / deathChance : 0;
            const killedByCompanion = (topThreat || partyMaluses.topNemesis) && Math.random() < plotShare;

            if (killedByCompanion) {
              // Prefer the Nemesis as killer when their sabotage outweighed the area-plot,
              // otherwise the area-amplified topThreat. The Nemesis's "ignored" status
              // unlocks more sinister narratives.
              const nemesisDominant =
                partyMaluses.topNemesis &&
                partyMaluses.topNemesis.deathContribution >= companionPlot;
              const killer = nemesisDominant
                ? companions.find(c => c.name === partyMaluses.topNemesis!.name) || topThreat
                : topThreat || companions.find(c => c.name === partyMaluses.topNemesis!.name);
              const killerNeglect = killer?.questsSinceInteraction ?? 0;
              const killerBond = typeof killer?.relationship === "number" ? killer.relationship : -10;
              const isNemesis = killerBond <= -10;

              const plotRoll = Math.random();
              const where = travelState?.currentArea?.name || "the dangerous frontier";
              let shortDesc: string;
              let fullDescription: string;

              if (isNemesis && killerNeglect >= 12) {
                // Long-ignored Nemesis: most damning narrative
                shortDesc = `Slain by a forsaken Nemesis: ${killer.name}`;
                fullDescription = `${killer.name} (${killer.race}) had been ignored for ${killerNeglect} quests — long enough to plot, recruit, and execute. The hero died in ${where}, never seeing the blade coming.`;
              } else if (isNemesis) {
                shortDesc = `Murdered by Nemesis ${killer.name}`;
                fullDescription = `Cut down in ${where} by ${killer.name} (${killer.race}) — a Nemesis whose hatred finally boiled over.`;
              } else if (topThreatBonus >= 50 && plotRoll < 0.5) {
                shortDesc = `Assassinated by ${killer.name}`;
                fullDescription = `Slain by ${killer.name} (${killer.race}) — a hostile companion who finally struck in the deadly ${where}`;
              } else if (plotRoll < 0.66) {
                shortDesc = `Ambushed via ${killer.name}'s plot`;
                fullDescription = `Lured into an ambush in ${where} by ${killer.name} (${killer.race}) — sold out by a hostile companion`;
              } else {
                shortDesc = `Betrayed by ${killer.name}`;
                fullDescription = `Stabbed in the back by ${killer.name} (${killer.race}) during a desperate moment in ${where}`;
              }
              const cause: DeathCause = { cause: "betrayal", shortDesc, fullDesc: fullDescription, killer: killer.name };
              setDeathCause(cause);
              if (isNemesis) setKillerName(killer.name);
              handleDeathRef.current(cause, undefined, isNemesis ? killer.name : undefined);
              return prev;
            }
            
            const cause = generateRandomDeathCause({
              monsterName,
              monsterRank: monster.rank.rank,
              playerLevel: stats.level,
              location: currentQuest.name,
              activeStatus,
              questName: currentQuest.name
            });
            setDeathCause(cause);
            handleDeathRef.current(cause);
            return prev;
          }
          
          // === WOUND SYSTEM INTEGRATION ===
          // Calculate combat result with critical hits
          const combatResult = calculateAttack({
            stats: { ...character.stats },
            class: character.class,
            level: stats.level
          }, false);
          
          // Monster attacks back - roll for wounds
          // Hostile Fighters/Mages amplify enemy damage (leaked openings, miscast wards)
          const baseMonsterDamage = Math.floor(Math.random() * (10 + monster.rank.rank * 5)) + monster.rank.rank * 2;
          const monsterDamage = Math.floor(baseMonsterDamage * partyMaluses.enemyDamageMult);
          const monsterCrit = checkCriticalHit(10 + monster.rank.rank * 2); // Monster dex scales with rank
          const damageType = getDamageTypeFromMonster(monsterName);
          
          // Roll for wound from monster attack, then let the party worsen/soften it
          const rolledWound = rollForWound(
            monsterDamage,
            monsterCrit,
            false, // monsters don't backstab (usually)
            monster.rank.rank,
            stats.level,
            character.race,
            monsterName,
            damageType
          );
          const woundResult = rolledWound
            ? applyPartyWoundModifiers(
                rolledWound,
                Math.round(partyMaluses.woundSeverityIncrease + sabotageAddSeverity),
                partyMaluses.contributions[0]?.name,
                Math.round(partyBonuses.woundSeverityReduction),
                partyBonuses.contributions.find(c => c.role === "Healer")?.name
              )
            : null;
          const newWound = woundResult?.wound ?? null;

          if (newWound && woundResult) {
            const { worsened, mitigated } = woundResult;
            if (worsened?.saboteur) {
              toast({
                title: `🩸 ${worsened.saboteur} let the wound fester`,
                description: <span className="text-stat-decrease">Severity worsened by {worsened.by}</span>,
                variant: "destructive",
                duration: 3500,
              });
            }
            if (mitigated?.healer) {
              toast({
                title: `💚 ${mitigated.healer} mitigated the wound!`,
                description: <span className="text-stat-increase">Severity reduced by {mitigated.by}</span>,
                duration: 3500,
              });
              setActivities(prev => trackActivity(prev, "relationship",
                `💚 ${mitigated.healer} mitigated a wound (severity −${mitigated.by})`));
            }
            setWounds(prev => [...prev, newWound]);
            
            // Check for fatal wound (severity 10 on vital area, neck sev10 = always decapitation)
            if (newWound.isFatal) {
              setFatalWound(newWound);
              const isDecapitation = newWound.bodyPart === "neck" && newWound.severity === 10;
              const cause = generateRandomDeathCause({
                monsterName,
                monsterRank: monster.rank.rank,
                playerLevel: stats.level,
                location: currentQuest.name,
                activeStatus: statusEffects.length > 0 ? statusEffects[0].name : undefined,
                questName: currentQuest.name
              });
              setDeathCause(cause);
              
              toast({
                title: isDecapitation ? `⚰️ DECAPITATED!` : `💀 FATAL WOUND!`,
                description: isDecapitation 
                  ? `${monsterName} severed your head clean off. No healing can save you now.`
                  : `${newWound.description} by ${monsterName}!`,
                variant: "destructive",
                duration: 5000
              });
              
              handleDeathRef.current(cause, newWound);
              return prev;
            }
            
            // Check for permanent conditions (blindness, lost limbs)
            const permanentCondition = getPermanentCondition(newWound);
            if (permanentCondition) {
              const permEffect = createPermanentEffect(
                permanentCondition.name,
                permanentCondition.description,
                permanentCondition.icon
              );
              setStatusEffects(prev => {
                if (prev.find(e => e.name === permEffect.name)) return prev;
                return [...prev, permEffect];
              });
              toast({
                title: `${permanentCondition.icon} PERMANENT: ${permanentCondition.name}!`,
                description: `${permanentCondition.description}. Only high-level healing can reverse this.`,
                variant: "destructive",
                duration: 8000
              });
              setCombatLog(prev => trackCombatLog(
                prev,
                `🦴 PERMANENT CONDITION: ${permanentCondition.name} — ${permanentCondition.description}`,
                0, 0, 0
              ));
            }
            
            // Non-fatal wound notification
            const icon = getWoundIcon(newWound.severity);
            toast({
              title: `${icon} Wounded! (Severity ${newWound.severity})`,
              description: `${newWound.name}: ${newWound.description}`,
              duration: 3000
            });
            
            setActivities(prev => trackActivity(prev, "combat", `Received ${newWound.name} from ${monsterName}`));
          }
          
          // Heal wounds slightly after successful combat (natural recovery)
          setWounds(prev => healWounds(prev, 1));
          
          // Track monster in codex
          setCodex(prev => addDiscovery(prev, 'monster', monsterName, monsterName, 
            `Rank ${monster.rank.rank} ${monster.rank.name} - ${monster.rank.description}`,
            { rank: monster.rank.rank, rankName: monster.rank.name }
          ));
          
          // Track combat and quest in activities
          setMonstersKilled(prev => trackMonsterKill(prev, monsterName, monster.rank.rank));
          setActivities(prev => trackActivity(prev, "combat", `Defeated Rank ${monster.rank.rank} ${monsterName} in ${currentQuest.name}${combatResult.critical ? ' (CRIT!)' : ''}`));
          
          const playerMaxHp = 100 + (stats.level * 10);
          const bleedingDamage = calculateBleedingDamage(wounds);
          const painPenalty = calculatePainPenalty(wounds);
          // Terrain healing/damage modifies effective HP
          const terrainEffects = getAreaEffects(travelState.currentArea.features);
          const terrainHpMod = terrainEffects.healPerTick * 3; // scaled for per-quest impact
          const playerCurrentHp = Math.max(1, Math.floor(playerMaxHp * (0.6 + Math.random() * 0.4)) - bleedingDamage + terrainHpMod);
          const enemyMaxHp = 50 + (monster.rank.rank * 20);
          
          // Combat log with wound info - always show full details
          const woundInfo = newWound ? ` | Received: ${newWound.name} (Sev ${newWound.severity})` : '';
          const critInfo = combatResult.critical ? ' [CRITICAL HIT!]' : '';
          
          setCombatLog(prev => trackCombatLog(
            prev,
            `⚔️ Defeated ${monsterName} (Rank ${monster.rank.rank})${critInfo}${woundInfo}`,
            playerCurrentHp,
            0,
            combatResult.damage,
            { playerMaxHp, enemyMaxHp, monsterRank: monster.rank.rank }
          ));
          
          // Roll for shard drop (only rank 5+)
          const shardDropped = rollForShard(monster.rank) ? 1 : 0;
          if (shardDropped > 0) {
            toast({
              title: "✨ RARE SHARD DROPPED!",
              description: `A shard dropped from the Rank ${monster.rank.rank} ${monster.rank.name}!`,
              duration: 5000
            });
          }
          

          // === QUEST PERFORMANCE SYSTEM ===
          const woundsThisQuest = newWound ? 1 : 0;
          const totalActiveWounds = wounds.length + woundsThisQuest;
          const performance = rollQuestPerformance(
            stats.level,
            currentQuest.rank?.rank || 1,
            totalActiveWounds,
            fame,
            combatResult.critical,
            worldData.difficulty ?? 2
          );
          
          // === DEVOTION EVENTS — bond-rank-driven companion actions ===
          const devotionEvents = rollDevotionEvents(companions, totalActiveWounds > 0);
          const devotion = sumDevotion(devotionEvents);
          const devotionPerfBoost = devotion.perfBoost;
          const devotionFame = devotion.fame;
          const devotionGold = devotion.gold;
          const devotionHealSeverity = devotion.healSeverity;
          const bondReciprocals = devotion.bondReciprocals;
          
          for (const ev of devotionEvents) {
            // Visual indicator: toast + activity log + ticker for romantic interludes
            toast({
              title: `${ev.icon} ${ev.title}`,
              description: <span className="text-stat-increase">{ev.companionName} {ev.narrative}</span>,
              duration: 4500,
            });
            setActivities(prev => trackActivity(prev, "relationship",
              `${ev.icon} ${ev.companionName} ${ev.narrative}`));
            if (ev.kind === "interlude") {
              setLegendaryEvents(prev => [
                createLegendaryEvent(`${ev.icon} ${ev.companionName} & ${character.name} — ${ev.narrative}`),
                ...prev,
              ].slice(0, 5));
            }
          }
          
          // Mid-battle healing from devotion: remove that much severity from worst wound
          if (devotionHealSeverity > 0) {
            setWounds(prev => healWorstWound(prev as any[], devotionHealSeverity) as typeof prev);
          }

          // === RIVALRY TICK — escalating bonuses from competitive companions ===
          const rivalryTick = tickRivalries(companions, rivalries);
          setRivalries(rivalryTick.rivalries);
          const rivalryTotals = sumRivalry(rivalryTick.events);
          const rivalryPerfBoost = rivalryTotals.perfBoost;
          const rivalryFame = rivalryTotals.fame;
          for (const np of rivalryTick.newPairs) {
            toast({
              title: `⚡ Rivalry Declared: ${np.nameA} vs. ${np.nameB}`,
              description: <span className="text-stat-increase">They compete for your love — both will push themselves harder for you.</span>,
              duration: 6000,
            });
            setActivities(prev => trackActivity(prev, "relationship",
              `⚡ ${np.nameA} and ${np.nameB} declared a rivalry for ${character.name}'s heart`));
          }
          for (const re of rivalryTick.events) {
            const reciprocationTag =
              re.reciprocated === "A" ? ` — favored ${re.nameA}` :
              re.reciprocated === "B" ? ` — favored ${re.nameB}` :
              ` — neither chosen`;
            toast({
              title: `${re.icon} ${re.title}`,
              description: <span className="text-stat-increase">{re.narrative}{reciprocationTag} (+{Math.round(re.perfBoost * 100)}% quest perf)</span>,
              duration: 4500,
            });
            setActivities(prev => trackActivity(prev, "relationship",
              `${re.icon} ${re.narrative}${reciprocationTag}`));
          }
          for (const res of rivalryTick.resolutions) {
            const winnerName = res.winner === "A" ? res.nameA : res.winner === "B" ? res.nameB : null;
            const title = res.winner === "tie"
              ? `💞 Rivalry Tied: ${res.nameA} & ${res.nameB}`
              : `💍 Rivalry Won by ${winnerName}`;
            const rewardLine = res.reward
              ? ` ${res.reward.icon} ${res.reward.label} — ${res.reward.description}`
              : "";
            toast({
              title,
              description: <span className="text-stat-increase">{res.narrative}{rewardLine}</span>,
              duration: 8000,
            });
            setLegendaryEvents(prev => [
              createLegendaryEvent(`${res.winner === "tie" ? "💞" : "💍"} ${title} — ${res.narrative}${rewardLine}`),
              ...prev,
            ].slice(0, 5));
            setActivities(prev => trackActivity(prev, "relationship", `${title} — ${res.narrative}${rewardLine}`));
          }
          
          // === Apply party bond bonuses + devotion + rivalry boosts to performance ===
          // Hostile companions sabotage the run (questPerformanceMalus, flatFameLoss + sabotage events)
          const totalPerfMult = Math.max(0.1,
            1 + partyBonuses.questPerformanceMult + devotionPerfBoost + rivalryPerfBoost
              - partyMaluses.questPerformanceMalus - sabotagePerfPenalty
          );
          const boostedRewardMult = performance.rewardMultiplier * totalPerfMult;
          const totalFlatFame = Math.round(
            performance.fameGain + partyBonuses.flatFameBonus + devotionFame + rivalryFame
              - partyMaluses.flatFameLoss - sabotageFameLoss
          );

          // Surface the aggregated bonus when meaningful
          if ((partyBonuses.questPerformanceMult + devotionPerfBoost + rivalryPerfBoost) > 0.05 && performance.grade > 0) {
            const totalPct = Math.round((partyBonuses.questPerformanceMult + devotionPerfBoost + rivalryPerfBoost) * 100);
            setActivities(prev => trackActivity(prev, "relationship",
              `🤝 Companions boosted quest rewards by +${totalPct}%`));
          }
          // Surface sabotage when meaningful
          if (partyMaluses.questPerformanceMalus > 0.05 && partyMaluses.contributions[0]) {
            const lossPct = Math.round(partyMaluses.questPerformanceMalus * 100);
            setActivities(prev => trackActivity(prev, "relationship",
              `🗡️ Hostile companions sabotaged the quest (−${lossPct}% rewards)`));
          }
          // Nemesis-neglect warning: dangerous and getting worse
          if (partyMaluses.topNemesis && partyMaluses.topNemesis.neglect >= 8) {
            setActivities(prev => trackActivity(prev, "relationship",
              `☠️ ${partyMaluses.topNemesis!.name} grows deadlier each quest you ignore them...`));
          }

          setLastPerformance({ ...performance, rewardMultiplier: boostedRewardMult, fameGain: totalFlatFame });

          // === RELATIONSHIP PERFORMANCE SNAPSHOT (graphed in the Bonds tab) ===
          setBondHistory(prev => {
            const bonds = companions.map(c => c.relationship || 0);
            const avg = bonds.length ? bonds.reduce((a, b) => a + b, 0) / bonds.length : 0;
            const best = bonds.length ? Math.max(...bonds) : 0;
            const worst = bonds.length ? Math.min(...bonds) : 0;
            const bestComp = companions.find(c => (c.relationship || 0) === best);
            const worstComp = companions.find(c => (c.relationship || 0) === worst);
            const snapshot: BondSnapshot = {
              quest: (prev[prev.length - 1]?.quest || 0) + 1,
              avgBond: Math.round(avg * 10) / 10,
              best,
              worst,
              bonuses: devotionEvents.length + rivalryTick.events.length,
              maluses: sabotageEvents.length + (partyMaluses.questPerformanceMalus > 0.02 ? 1 : 0),
              perfMult: Math.round(totalPerfMult * 100) / 100,
              bestName: bestComp?.name,
              worstName: worstComp?.name,
            };
            return [...prev, snapshot].slice(-60);
          });

          // Apply (boosted) fame to the hero
          setFame(prev => Math.max(-100, prev + totalFlatFame));
          
          // Reciprocal bond boosts to companions who triggered devotion events
          if (Object.keys(bondReciprocals).length > 0) {
            setCompanions(comps => comps.map(c => {
              const boost = bondReciprocals[c.name];
              if (!boost) return c;
              const cap = c.bondCap || 10;
              return { ...c, relationship: Math.min(cap, (c.relationship || 0) + boost) };
            }));
          }
          
          // Performance toast
          if (performance.grade === 0) {
            toast({
              title: `${performance.icon} Quest Failed!`,
              description: `${currentQuest.name} — No rewards earned`,
              variant: "destructive",
              duration: 4000
            });
          } else if (performance.grade >= 8) {
            toast({
              title: `${performance.icon} ${performance.name}! (+${totalFlatFame} Fame)`,
              description: `${currentQuest.name} — ${Math.floor(boostedRewardMult * 100)}% rewards!`,
              duration: 5000
            });
          }
          
          setActivities(prev => trackActivity(prev, "quest", `${performance.icon} ${currentQuest.name}: ${performance.name} (Grade ${performance.grade}/10)`));
          
          // Record the grade — the hero's recent record decides which recruits show up
          setRecentGrades(prev => [...prev, performance.grade].slice(-10));
          setRunStats(r => ({ ...r, gradedQuests: r.gradedQuests + 1, highGradeQuests: r.highGradeQuests + (performance.grade >= 7 ? 1 : 0) }));

          
          // Calculate rewards with rank multipliers, difficulty bonus, AND performance + bond bonuses
          const difficultyMultipliers = [0, 1.0, 1.2, 1.5, 2.0, 3.0, 4.5]; // Index 0 unused, 1-6 for difficulties
          const difficultyBonus = difficultyMultipliers[gameDifficulty] ?? 1.2;
          const performanceMultiplier = boostedRewardMult;
          const goldMult = Math.max(0.1, 1 + partyBonuses.goldMult - partyMaluses.goldMalus);
          
          const treasureFound = Math.max(0, Math.floor(((Math.random() * 50 + 10) * monster.rank.goldMultiplier * difficultyBonus * performanceMultiplier * goldMult) + devotionGold - sabotageGoldLoss));
          const enemiesKilled = Math.floor(Math.random() * 5) + 1;
          
          // Weather changes
          if (Math.random() < 0.2) {
            const newWeather = getRandomWeather();
            setWeather(newWeather);
            setActivities(prev => trackActivity(prev, "event", `Weather changed to ${newWeather.name}`));
          }
          
          // Materials gathering
          if (shouldGatherMaterials()) {
            const gathering = getRandomGatheringActivity();
            setMaterials(prev => {
              const existing = prev.find(m => m.name === gathering.material);
              if (existing) {
                return prev.map(m => m.name === gathering.material ? {...m, amount: m.amount + gathering.amount} : m);
              }
              return [...prev, {name: gathering.material, amount: gathering.amount}];
            });
            setActivities(prev => trackActivity(prev, "gather", gathering.description));
            
            // Gain skill experience
            const skillName = gathering.action.includes("Fish") ? "Fishing" : 
                            gathering.action.includes("Mine") ? "Mining" :
                            gathering.action.includes("Chop") ? "Carpentry" : "Herbalism";
            setLifeSkills(prev => prev.map(s => s.name === skillName ? gainSkillExperience(s, 10) : s));
          }
          
          // Alignment shifts
          if (Math.random() < 0.15) {
            const newAlignment = shiftAlignment(alignment);
            if (newAlignment !== alignment) {
              setAlignment(newAlignment);
              setActivities(prev => trackActivity(prev, "event", `Alignment shifted to ${newAlignment}`));
            }
          }
          
          // Deity favor changes
          if (Math.random() < 0.2) {
            const favorChange = Math.random() < 0.5 ? 5 : -5;
            setDeity(prev => ({...prev, favor: Math.max(0, Math.min(100, prev.favor + favorChange))}));
          }
          
          
          setTreasure(t => t + treasureFound);
          
          // Random shop visit (20% chance)
          const shouldVisitShop = Math.random() < 0.2 && treasure > 50;
          let goldGained = currentQuest.goldReward;
          
          if (shouldVisitShop) {
            goldGained += treasure;
            setTreasure(0);
            toast({
              title: `Visited ${shopName}`,
              description: `Sold treasure for ${treasure} gold!`
            });
            
            // Random equipment upgrade (50% chance when at shop) - only upgrade filled slots
            if (Math.random() < 0.5) {
              const filledSlots = Object.keys(character.equipment).filter(s => character.equipment[s] !== null);
              if (filledSlots.length > 0) {
                const slot = filledSlots[Math.floor(Math.random() * filledSlots.length)];
                const newItem = `Enhanced ${character.equipment[slot]}`;
                
                setCharacter(c => ({
                  ...c,
                  equipment: {
                    ...c.equipment,
                    [slot]: newItem
                  }
                }));
                
                setCodex(prev => addDiscovery(prev, 'item', `${slot}_${newItem}`, 
                  newItem, 
                  `${slot} equipment`,
                  { slot, type: 'equipment', upgraded: true }
                ));
                
                toast({
                  title: "Equipment Upgraded!",
                  description: `Upgraded ${slot}!`
                });
              }
            }
          }
          
          // LoveQuest: the first completed companion quest produces the one and only fated recruit.
          if (isLoveQuest && loveQuest.stage === "skirmish" && !loveQuest.soulmateName && companions.length === 0) {
            const characterWithSkills = { ...character, skills: lifeSkills };
            const generated = generateCompanion(worldData, characterWithSkills, [], fame, {
              recentGrades, level: stats.level, zonesVisited: runStats.areasVisited, wealth: stats.gold,
              dangerLevel: (travelState?.currentRegion?.dangerLevel ?? 0) + (travelState?.currentArea?.dangerModifier ?? 0),
            });
            const fated = prepareLoveSoulmate(generated);
            setCompanions([fated]);
            const nextLove = { ...loveQuest, soulmateName: fated.name };
            loveQuestRef.current = nextLove;
            setLoveQuest(nextLove);
            setCodex(prev => addDiscovery(prev, "companion", `${fated.name}_${fated.race}`, fated.name, fated.description,
              { race: fated.race, class: fated.class, gender: fated.gender, alignment: fated.alignment, compatibility: fated.compatibility, loveQuest: true }));
            setActivities(prev => trackActivity(prev, "relationship", `💘 Fated companion quest “${currentQuest.name}” revealed ${fated.name}; their Bond 10 cap is unlocked.`));
            setLegendaryEvents(prev => [createLegendaryEvent(`💘 FATED ENCOUNTER: ${fated.name} is ${character.name}'s one possible soulmate!`), ...prev].slice(0, 5));
            toast({ title: `💘 Fated Companion: ${fated.name}`, description: "Your only LoveQuest companion. Their path to Bond 10 is unlocked!", important: true, duration: 9000 });
          }

          // Update encounter state with quest completion - companions earned through special encounters
          {
            const prevEncounter = encounterState;
            if (isLoveQuest && !canRecruitDuringLoveQuest(loveQuest.stage)) {
              setEncounterState({ ...prevEncounter, activeEncounter: null, encounterProgress: 0 });
            } else {
            const updatedEncounter = updateEncounterState(prevEncounter, currentQuest, companions.length, {
              activeFull: companions.length >= ACTIVE_COMPANION_SLOTS,
              reserveFull: companions.length >= ACTIVE_COMPANION_SLOTS && reserveCompanions.length >= RESERVE_COMPANION_SLOTS
            });
            
            // Check for active encounter progress display
            if (updatedEncounter.activeEncounter && updatedEncounter.encounterProgress > 0 && 
                updatedEncounter.encounterProgress < 100 && prevEncounter.encounterProgress !== updatedEncounter.encounterProgress) {
              const encounter = updatedEncounter.activeEncounter;
              toast({
                title: `✨ ${encounter.name}`,
                description: `${encounter.description} (${Math.floor(updatedEncounter.encounterProgress)}% progress)`,
                duration: 4000
              });
            } else if (updatedEncounter.activeEncounter && !prevEncounter.activeEncounter) {
              // New encounter triggered!
              const encounter = updatedEncounter.activeEncounter;
              toast({
                title: `🌟 Special Encounter Begins: ${encounter.name}`,
                description: `${encounter.description}`,
                duration: 6000
              });
              setActivities(prev => trackActivity(prev, "event", `Special encounter began: ${encounter.name}`));
            }
            
            // Check for encounter completion
            if (updatedEncounter.encounterProgress >= 100 && updatedEncounter.activeEncounter) {
              const result = completeEncounter(updatedEncounter);
              
              if (result.shouldAttractCompanion && result.preference) {
                const totalCompanions = companions.length + reserveCompanions.length;
                const reserveFull = reserveCompanions.length >= RESERVE_COMPANION_SLOTS;
                const activeFull = companions.length >= ACTIVE_COMPANION_SLOTS;
                
                if (activeFull && reserveFull) {
                  // Both pools full — encounter wasted
                  toast({
                    title: "💔 Companion Turned Away",
                    description: "Your retinue is at full capacity (10 active + 50 reserve)",
                    duration: 5000
                  });
                } else {
                  // Generate companion with preference matching
                  const characterWithSkills = { ...character, skills: lifeSkills };
                  const newCompanion = generateCompanion(worldData, characterWithSkills, companions, fame, { recentGrades, level: stats.level, zonesVisited: runStats.areasVisited, wealth: stats.gold, dangerLevel: (travelState?.currentRegion?.dangerLevel ?? 0) + (travelState?.currentArea?.dangerModifier ?? 0) });
                  
                  // Override preferences to match the encounter preference
                  if (result.preference && !newCompanion.preferences.includes(result.preference)) {
                    newCompanion.preferences[0] = result.preference;
                  }
                  
                  const goesToReserve = activeFull;
                  if (goesToReserve) {
                    setReserveCompanions(r => [...r, newCompanion]);
                  } else {
                    setCompanions(c => [...c, newCompanion]);
                  }
                  
                  // Track companion in codex
                  setCodex(prev => addDiscovery(prev, 'companion', `${newCompanion.name}_${newCompanion.race}`, 
                    newCompanion.name, 
                    newCompanion.description,
                    { race: newCompanion.race, class: newCompanion.class, gender: newCompanion.gender, alignment: newCompanion.alignment, compatibility: newCompanion.compatibility }
                  ));
                  
                  const compatibilityDesc = newCompanion.compatibility >= 5 ? "highly compatible" :
                                           newCompanion.compatibility >= 3 ? "somewhat compatible" : "interested";
                  
                  const encounterName = updatedEncounter.activeEncounter?.name || "a special encounter";
                  
                  toast({
                    title: goesToReserve ? `🛖 Reserve Companion: ${newCompanion.name}` : `💖 Companion Earned: ${newCompanion.name}`,
                    description: <span className="text-stat-increase">{goesToReserve ? "Active party full — sent to reserve. " : ""}Met through "{encounterName}" ({compatibilityDesc}). Bond Cap: {newCompanion.bondCap}{newCompanion.capLocked ? " 🔒 LOCKED — they will never warm to you" : ""}</span>,
                    duration: 8000
                  });
                  
                  setActivities(prev => trackActivity(prev, "relationship", `${newCompanion.name} ${goesToReserve ? "joined reserve" : "joined active party"} after "${encounterName}" (Compatibility: ${newCompanion.compatibility})`));
                }
              }
              
              setEncounterState(result.newState);
            } else {
              setEncounterState(updatedEncounter);
            }
            }
          }
          
          let resolvedThreat: ReturnType<typeof rollThreatResolutions> = null;
          // === THREAT RESOLUTION === the fated partner cannot be disposed of or replaced.
          if (!isLoveQuest || canRecruitDuringLoveQuest(loveQuest.stage)) {
            const resArea = travelState?.currentArea?.name || "the wilds";
            const resDanger = (travelState?.currentRegion?.dangerLevel ?? 0) + (travelState?.currentArea?.dangerModifier ?? 0);
            const caps = getResolutionCapabilities(character, lifeSkills, stats, stats.level);
            const resolution = rollThreatResolutions(companions, caps, resArea, resDanger, alignment);
            resolvedThreat = resolution;
            if (resolution) {
              const label = methodLabel[resolution.method];
              if (resolution.outcome === "removed") {
                setCompanions(prev => prev.filter(c => c.name !== resolution.companionName));
                toast({
                  title: `${resolution.icon} ${label}: ${resolution.companionName} removed`,
                  description: resolution.narrative,
                  duration: 9000,
                });
                setActivities(prev => trackActivity(prev, "relationship", `${resolution.icon} ${label} — ${resolution.narrative}`));
              } else if (resolution.outcome === "pacified") {
                setCompanions(prev => prev.map(c => c.name === resolution.companionName
                  ? { ...c, relationship: resolution.newRelationship ?? 0, questsSinceInteraction: 0, driftTag: undefined }
                  : c));
                toast({
                  title: `${resolution.icon} ${label}: peace with ${resolution.companionName}`,
                  description: resolution.narrative,
                  duration: 9000,
                });
                setActivities(prev => trackActivity(prev, "relationship", `${resolution.icon} ${label} — ${resolution.narrative}`));
              } else {
                setCompanions(prev => prev.map(c => c.name === resolution.companionName
                  ? { ...c, relationship: Math.max(-10, resolution.newRelationship ?? c.relationship) }
                  : c));
                toast({
                  title: `⚠️ ${label} failed!`,
                  description: resolution.narrative,
                  variant: "destructive",
                  duration: 9000,
                });
                setActivities(prev => trackActivity(prev, "relationship", `⚠️ Failed ${label} on ${resolution.companionName} — ${resolution.narrative}`));
              }
            }
          }

          // Update companion relationships dynamically based on quest performance
          const gameDifficultyForRel = worldData.difficulty || 2;
          const driftDanger = (travelState?.currentRegion?.dangerLevel ?? 0) + (travelState?.currentArea?.dangerModifier ?? 0);
          const randomaEvents = new globalThis.Map<string, RandomaBondEvent>(companions.map(comp => [comp.name,
            gameDifficultyForRel === 6 ? resolveRandomaBond(comp, performance.grade) : { bondDelta: 0 }]));
          for (const [name, event] of randomaEvents) {
            if (event.narrative) setActivities(prev => trackActivity(prev, "relationship", `🎭 ${event.narrative}`));
          }
          const bondRoster = companions.filter(comp => !(resolvedThreat?.outcome === "removed" && resolvedThreat.companionName === comp.name)).map(comp => {
            const boost = bondReciprocals[comp.name] || 0;
            let next = boost ? { ...comp, relationship: Math.min(comp.bondCap || 10, (comp.relationship || 0) + boost) } : comp;
            if (resolvedThreat?.companionName === comp.name && resolvedThreat.outcome !== "removed") {
              next = { ...next, relationship: resolvedThreat.newRelationship ?? next.relationship,
                ...(resolvedThreat.outcome === "pacified" ? { questsSinceInteraction: 0, driftTag: undefined } : {}) };
            }
            return next;
          });
          const questHeirs: ChildInfo[] = [];
          const updatedBonds = bondRoster.map(comp => {
            const comps = bondRoster;
            const maskEvent = randomaEvents.get(comp.name);
            // === BOND CAP BREAKTHROUGH === devotion can transcend destiny (5 → 8 → 10)
            const bt = tryBondCapBreakthrough(comp, comps, fame);
            if (bt.breakthrough) {
              comp = { ...comp, bondCap: bt.bondCap };
              toast({
                title: `💖 ${comp.name} transcends their limits!`,
                description: bt.bondCap === 10
                  ? `Their devotion knows no ceiling — Bond Rank 10 is now possible`
                  : `Bond ceiling raised to Rank 8`,
                duration: 6000,
              });
              setActivities(prev => trackActivity(prev, "relationship",
                `💖 ${comp.name}'s devotion breaks through — bond ceiling now Rank ${bt.bondCap}`));
            }
            const bondCap = comp.bondCap || 10;

            
            // === PASSIVE MOOD DRIFT (calm areas stabilize, neglect decays) ===
            // Increment ignored counter; reset on gifts/apologies/repair quests elsewhere
            const nextIgnored = (comp.questsSinceInteraction ?? 0) + 1;
            const drifted = applyMoodDrift({ ...comp, questsSinceInteraction: nextIgnored }, driftDanger);
            
            if (drifted.driftTag === "stabilized" && Math.random() < 0.25) {
              setActivities(prev => trackActivity(prev, "relationship",
                `🕊️ ${comp.name}'s mood stabilizes in the calm of ${travelState?.currentArea?.name || "this place"}`));
            } else if (drifted.driftTag === "abandoned") {
              if (Math.random() < 0.4) {
                toast({
                  title: `💔 ${comp.name} feels abandoned`,
                  description: `${nextIgnored} quests without a gift, apology, or repair effort`,
                  variant: "destructive",
                  duration: 5000,
                });
                setActivities(prev => trackActivity(prev, "relationship",
                  `💔 ${comp.name} feels abandoned (${nextIgnored} quests ignored) — bond decays`));
              }
            } else if (drifted.driftTag === "ignored" && Math.random() < 0.2) {
              setActivities(prev => trackActivity(prev, "relationship",
                `😞 ${comp.name} feels ignored (${nextIgnored} quests without attention)`));
            }
            
            // Calculate relationship delta using performance, difficulty, fame, etc.
            const delta = calculateRelationshipDelta(
              performance.grade,
              gameDifficultyForRel,
              fame,
              comp.compatibility || 0,
              drifted.relationship,
              comp.progressionRate,
              comp.preferences || [],
              currentQuest.type
            );
            
            // Clamp between -10 and bondCap
            const newRel = Math.max(-10, Math.min(bondCap, drifted.relationship + delta + (maskEvent?.bondDelta || 0)));
            const oldLevel = Math.floor(comp.relationship);
            const newLevel = Math.floor(newRel);
            const oldName = getRelationshipName(comp.relationship);
            const newName = getRelationshipName(newRel);
            
            // Track positive relationship milestones (like VN scene unlocks)
            if (newLevel > oldLevel && newLevel >= 2) {
              const milestone = generateMilestone(newLevel, comp.name, comp.race);
              if (milestone) {
                setRomanceDiary(prev => [...prev, milestone]);
                toast({
                  title: `💕 ${milestone.name}`,
                  description: `${comp.name}: ${milestone.description}`,
                  duration: 5000
                });
                setActivities(prev => trackActivity(prev, "relationship", `${milestone.name} with ${comp.name}: ${milestone.description}`));
              }
            }

            // === BOND INTERLUDES — a scene for every rank climbed or lost ===
            if (newLevel !== oldLevel) {
              const climbing = newLevel > oldLevel;
              const gradeInfo = performanceGrades.find(g => g.grade === performance.grade);
              const hostileCause = !climbing && performance.grade <= 3
                ? `Your "${currentQuest.name}" ended ${(gradeInfo?.name || "badly").toLowerCase()} — and she carried the cost of it.`
                : undefined;
              const scene = generateBondInterlude(
                comp,
                newLevel,
                climbing ? newName : getRelationshipName(newRel),
                climbing ? "romance" : "hostile",
                hostileCause
              );
              setInterludeQueue(prev => [...prev, scene]);
              setActivities(prev => trackActivity(prev, "relationship",
                `${scene.icon} ${scene.title} — ${comp.name} (Bond ${newLevel}): ${scene.quote}`));
            }
            
            
            // Relationship name change notifications
            if (oldName !== newName) {
              if (newRel > comp.relationship) {
                toast({
                  title: `${comp.name} relationship improved!`,
                  description: <span className="text-stat-increase">Now {newName}</span>
                });
              } else {
                toast({
                  title: `${comp.name} relationship deteriorated!`,
                  description: <span className="text-stat-decrease">Now {newName}</span>,
                  variant: "destructive"
                });
                setActivities(prev => trackActivity(prev, "relationship", `⚠️ ${comp.name} is now "${newName}" (relationship: ${Math.floor(newRel)})`));
              }
            }
            
            // Companion threat check at deep negative levels
            if (newRel <= -5 && comp.relationship > -5) {
              const threat = isCompanionThreat(newRel);
              toast({
                title: `⚔️ ${comp.name} has become ${threat.severity}!`,
                description: `They may actively work against you. Combat encounters +${threat.combatBonus}% difficulty.`,
                variant: "destructive",
                duration: 8000
              });
              setLegendaryEvents(prev => [
                createLegendaryEvent(`⚔️ ${comp.name} has turned ${threat.severity}! Relationship at ${Math.floor(newRel)}`),
                ...prev
              ].slice(0, 5));
            }
            
            // Nemesis at -10
            if (newRel <= -9.5 && comp.relationship > -9.5) {
              setLegendaryEvents(prev => [
                createLegendaryEvent(`💀 NEMESIS: ${comp.name} has become ${character.name}'s deadliest enemy!`),
                ...prev
              ].slice(0, 5));
            }
            
            // Bond cap warning
            if (newRel >= bondCap - 0.5 && comp.relationship < bondCap - 0.5) {
              toast({
                title: `${comp.name} Bond Capped`,
                description: `Bond level capped at ${bondCap} (Compatibility: ${comp.compatibility || 'N/A'})`,
                variant: "default"
              });
            }
            
            // Soul-bond & heir at max relationship (only if bond cap is 10).
            // PERPETUAL MOTION: any bond-10 partner — any gender, any species — bears an heir.
            // No cap, no "mother" bias, no "already sired" gate. Interspecies fantasy romance forever.
            if (newRel >= 10 && bondCap === 10 && comp.relationship < 10) {
              if (!married) setMarried(comp);
              setFavoriteCompanionName(prev => prev || comp.name);

              setLegendaryEvents(prev => [
                createLegendaryEvent(`💍 MAX BOND 10: ${comp.name} (${comp.race}) and ${character.name} have soul-bonded!`),
                ...prev
              ].slice(0, 5));

              toast({
                title: "💍 Soul Bond Achieved!",
                description: `${comp.name} and ${character.name} are now bonded for life!`
              });

              const child = generateChild(character.name, character.race, comp.name, comp.race,
                nextHeirRole(character.gender, heirPathRef.current, [...children, ...questHeirs]));
              questHeirs.push(child);
              setOffspringData(child);
              setHasOffspring(true);
              setUniqueHeirMothers(prev => prev.includes(comp.name) ? prev : [...prev, comp.name]);

              const newCount = children.length + questHeirs.length;
              toast({
                title: `👶 Heir Born — Lineage #${newCount}`,
                description: `${child.name} (${child.gender}, ${character.race}/${comp.race}) is born of ${character.name} & ${comp.name}! Traits: ${child.traits.join(", ")}`,
                duration: 8000
              });

              setLegendaryEvents(prev => [
                createLegendaryEvent(`🌟 LINEAGE #${newCount}: ${child.name} — heir of ${character.name} & ${comp.name} (${character.race}×${comp.race}).`),
                ...prev
              ].slice(0, 5));
            }

            return {
              ...comp,
              relationship: newRel,
              relationshipName: newName,
              questsSinceInteraction: nextIgnored,
              randoma: maskEvent?.mask || comp.randoma,
              uncertainClue: maskEvent?.narrative || comp.uncertainClue,
            };
          });
          setCompanions(current => current.map(comp => updatedBonds.find(updated => updated.name === comp.name) || comp));
          if (questHeirs.length) setChildren(prev => [...prev, ...questHeirs]);

          // === LOVEQUEST OVERTURES === dates, gifts, shared quests and romance build the fated bond.
          if (isLoveQuest && loveQuest.stage === "skirmish" && companions[0]) {
            const fated = companions[0];
            const overture = rollLoveOverture(fated.name, currentQuest.name, performance.grade, loveQuest.timeLimitMinutes);
            setCompanions(comps => comps.map((comp, index) => {
              if (index !== 0) return comp;
              const relationship = Math.min(10, comp.relationship + overture.bondGain);
              return { ...comp, relationship, relationshipName: getRelationshipName(relationship), questsSinceInteraction: 0 };
            }));
            const nextLove = { ...loveQuest, overtures: loveQuest.overtures + 1 };
            loveQuestRef.current = nextLove;
            setLoveQuest(nextLove);
            setActivities(prev => trackActivity(prev, "relationship", `${overture.icon} ${overture.title}: ${overture.narrative} (+${overture.bondGain} bond)`));
            toast({
              title: `${overture.icon} ${overture.title} with ${fated.name}`,
              description: <span className="text-stat-increase">{overture.narrative} (+{overture.bondGain} bond)</span>,
              duration: 5000,
            });
          }

          // === LOVE CAMPAIGN === the same soulmate can grow one 50-heir dynasty.
          if (isLoveQuest && loveQuest.stage === "dynasty" && companions[0]?.relationship >= 10 &&
              children.length < DYNASTY_HEIR_GOAL && Math.random() < 0.35) {
            const fated = companions[0];
            const child = generateChild(character.name, character.race, fated.name, fated.race,
              nextHeirRole(character.gender, heirPathRef.current, [...children, ...questHeirs]));
            setChildren(prev => [...prev, child]);
            setHasOffspring(true);
            if (children.length === 0) setOffspringData(child);
            const dynastySize = children.length + 1;
            setActivities(prev => trackActivity(prev, "relationship", `👑 Dynasty heir ${dynastySize}/${DYNASTY_HEIR_GOAL}: ${child.name}, child of ${character.name} and ${fated.name}.`));
            toast({
              title: `👶 Dynasty Heir ${dynastySize}/${DYNASTY_HEIR_GOAL}`,
              description: `${child.name} joins the dynasty of ${character.name} and ${fated.name}.`,
              important: dynastySize === DYNASTY_HEIR_GOAL,
              duration: 6000,
            });
          }
          
          // === APOLOGY EVENTS — random repair opportunities for negative companions ===
          companions.forEach((comp) => {
            if (comp.relationship >= 0) return;
            
            const apologyResult = rollForApologyEvent(comp.name, comp.relationship, fame);
            if (apologyResult) {
              const { event, success, actualGain } = apologyResult;
              const narrative = event.description.replace("{companion}", comp.name);
              
              setCompanions(comps => comps.map(c => {
                if (c.name === comp.name) {
                  const newRel = Math.min(c.bondCap || 10, c.relationship + actualGain);
                  const newName = getRelationshipName(newRel);
                  return { ...c, relationship: newRel, relationshipName: newName, questsSinceInteraction: 0 };
                }
                return c;
              }));
              
              if (success) {
                toast({
                  title: `${event.icon} ${event.name}!`,
                  description: <span className="text-stat-increase">{character.name} {narrative} (+{actualGain.toFixed(1)} bond)</span>,
                  duration: 6000
                });
              } else {
                toast({
                  title: `${event.icon} ${event.name} (Awkward...)`,
                  description: `${character.name} tried but ${comp.name} wasn't convinced. (+${actualGain.toFixed(1)})`,
                  duration: 4000
                });
              }
              
              setActivities(prev => trackActivity(prev, "relationship", 
                `${event.icon} ${event.name} with ${comp.name}: ${success ? "Success" : "Partial"} (+${actualGain.toFixed(1)})`
              ));
            }
          });
          
          // === REPAIR QUEST TRIGGERS — special quests to fix hostile relationships ===
          if (!activeRepairQuest) {
            for (const comp of companions) {
              if (comp.relationship <= -3) {
                const repairQuest = rollForRepairQuest(comp.name, comp.relationship, stats.questsCompleted);
                if (repairQuest) {
                  setActiveRepairQuest(repairQuest);
                  toast({
                    title: `${repairQuest.icon} Repair Quest Available!`,
                    description: `"${repairQuest.name}" — ${repairQuest.description}`,
                    duration: 8000
                  });
                  setLegendaryEvents(prev => [
                    createLegendaryEvent(`${repairQuest.icon} REPAIR QUEST: "${repairQuest.name}" — A chance to mend the bond with ${comp.name}!`),
                    ...prev
                  ].slice(0, 5));
                  setActivities(prev => trackActivity(prev, "relationship", 
                    `${repairQuest.icon} Repair quest triggered: "${repairQuest.name}" for ${comp.name}`
                  ));
                  break; // Only one at a time
                }
              }
            }
          }
          
          // === REPAIR QUEST COMPLETION — auto-completes alongside normal quests ===
          if (activeRepairQuest) {
            // 30% chance per quest to "complete" the repair quest
            if (Math.random() < 0.3) {
              const repairResult = calculateRepairQuestReward(activeRepairQuest, performance.grade);
              
              setCompanions(comps => comps.map(c => {
                if (c.name === activeRepairQuest.companionName) {
                  const newRel = Math.min(c.bondCap || 10, c.relationship + repairResult.relationshipGain);
                  const newName = getRelationshipName(newRel);
                  return { ...c, relationship: newRel, relationshipName: newName, questsSinceInteraction: 0 };
                }
                return c;
              }));
              
              toast({
                title: `${activeRepairQuest.icon} Repair Quest Complete!`,
                description: <span className="text-stat-increase">{repairResult.narrative} (+{repairResult.relationshipGain.toFixed(1)} bond)</span>,
                duration: 8000
              });
              
              setActivities(prev => trackActivity(prev, "relationship", 
                `${activeRepairQuest.icon} Completed "${activeRepairQuest.name}" (+${repairResult.relationshipGain.toFixed(1)} bond with ${activeRepairQuest.companionName})`
              ));
              
              setActiveRepairQuest(null);
            }
          }
          
          // Tick down status effect durations
          const { remaining: tickedEffects, expired: expiredEffects } = tickStatusEffects(statusEffects);
          if (expiredEffects.length > 0) {
            setStatusEffects(tickedEffects);
            expiredEffects.forEach(exp => {
              toast({
                title: `${exp.name} wore off`,
                description: `Effect expired after running its course`
              });
            });
          }
          
          if (Math.random() < 0.2) {
            const gameDiffForEffect = worldData.difficulty || 2;
            const newEffect = getRandomStatusEffect(undefined, gameDiffForEffect);
            setStatusEffects(prev => {
              if (prev.find(e => e.name === newEffect.name)) return prev;
              return [...prev, newEffect];
            });
            toast({
              title: `${newEffect.icon} ${newEffect.name}! (${newEffect.duration} ticks)`,
              description: newEffect.description
            });
          }
          if (Math.random() < 0.15 && statusEffects.length > 0) {
            const removable = statusEffects.filter(e => !e.isPermanent && e.duration !== -1);
            if (removable.length > 0) {
              const removed = removable[Math.floor(Math.random() * removable.length)];
              setStatusEffects(prev => prev.filter(e => e.name !== removed.name));
              toast({
                title: `${removed.name} wore off`,
                description: "Effect removed"
              });
            }
          }
          
          setStats((() => {
            const s = stats;
            // Apply active effect multipliers and difficulty bonus
            const expMultiplier = activeEffects.some(e => e.type === 'exp_boost' && e.endTime > Date.now()) ? 2 : 1;
            const goldMultiplier = activeEffects.some(e => e.type === 'gold_boost' && e.endTime > Date.now()) ? 1.5 : 1;
            const shardMultiplier = activeEffects.some(e => e.type === 'shard_boost' && e.endTime > Date.now()) ? 2 : 1;
            
            // Apply terrain feature effects
            const areaEffects = getAreaEffects(travelState.currentArea.features);
            
            const newExp = s.exp + Math.floor(currentQuest.expReward * monster.rank.expMultiplier * expMultiplier * difficultyBonus * performanceMultiplier * areaEffects.expMultiplier);
            const expResult = applyQuestExp(s, newExp);
            const levelUp = expResult.leveledUp;
            const adjustedShardDrop = Math.floor(shardDropped * shardMultiplier);
            const newShards = s.shards + adjustedShardDrop;
            const adjustedGold = Math.floor(goldGained * goldMultiplier * difficultyBonus * performanceMultiplier * areaEffects.goldMultiplier);
            
            if (levelUp) {
              toast({
                title: "Level Up!",
                description: <span className="text-stat-increase">Now Level {s.level + 1}</span>
              });
            }
            
            // Roll for new skill/spell/equipment unlock on quest complete
            const newSkill = rollForNewSkill(character.skills, character.class);
            if (newSkill) {
              setCharacter(c => ({ ...c, skills: [...c.skills, newSkill] }));
              setCodex(prev => addDiscovery(prev, 'skill', newSkill, newSkill, `Learned through adventuring`));
              toast({ title: "⚔️ New Skill Learned!", description: newSkill, duration: 5000 });
            }
            
            const newSpell = rollForNewSpell(character.spells, character.class);
            if (newSpell) {
              setCharacter(c => ({ ...c, spells: [...c.spells, newSpell] }));
              setCodex(prev => addDiscovery(prev, 'spell', newSpell.name, newSpell.name, `Spell mastered through experience`));
              toast({ title: "✨ New Spell Mastered!", description: newSpell.name, duration: 5000 });
            }
            
            const equipUnlock = rollForEquipmentUnlock(character.equipment, character.class, worldData.timeline);
            if (equipUnlock) {
              setCharacter(c => ({ ...c, equipment: { ...c.equipment, [equipUnlock.slot]: equipUnlock.item } }));
              setCodex(prev => addDiscovery(prev, 'item', `${equipUnlock.slot}_${equipUnlock.item}`, equipUnlock.item, `${equipUnlock.slot} slot unlocked`, { slot: equipUnlock.slot, type: 'equipment' }));
              toast({ title: "🎒 Equipment Slot Unlocked!", description: `${equipUnlock.slot}: ${equipUnlock.item}`, duration: 5000 });
            }
            
            // Check for summon (every 10000 shards - extremely rare!)
            if (canSummon(newShards)) {
              const newSummon = generateSummon();
              setSummons(prev => [...prev, newSummon]);
              
              // Add legendary ticker event for summon
              setLegendaryEvents(prev => [
                createLegendaryEvent(`🌟 LEGENDARY SUMMON: ${newSummon.name} acquired after collecting 10,000 shards!`),
                ...prev
              ].slice(0, 5));
              
              toast({
                title: "🌟 LEGENDARY SUMMON ACQUIRED!",
                description: `${newSummon.name} - You collected 10,000 shards!`,
                duration: 10000
              });
              return {
                level: expResult.level,
                exp: expResult.exp,
                expToNext: expResult.expToNext,
                gold: s.gold + adjustedGold,
                questsCompleted: s.questsCompleted + 1,
                enemiesDefeated: s.enemiesDefeated + enemiesKilled,
                treasureFound: s.treasureFound + treasureFound,
                shards: newShards - getShardsNeededForSummon(),
                generation: s.generation,
                totalDeaths: s.totalDeaths
              };
            }
            
            const newLevel = levelUp ? s.level + 1 : s.level;
            
            // Update travel state - increment quests in area and potentially travel
            setTravelState((() => {
              const prevTravel = travelState;
              const updatedTravel = {
                ...prevTravel,
                questsInCurrentArea: prevTravel.questsInCurrentArea + 1
              };
              
              // Check if we should move to a new area
              if (shouldChangeArea(updatedTravel.questsInCurrentArea)) {
                // Champion encounter at end of area!
                const champion = generateChampion(
                  updatedTravel.currentRegion.dangerLevel,
                  updatedTravel.currentArea.name,
                  newLevel
                );
                const champResult = resolveChampionEncounter(
                  champion,
                  newLevel,
                  character.stats,
                  championsDefeated
                );
                
                setChampionsDefeated(prev => prev + 1);
                setFame(prev => prev + scaleQuestFame(champResult.fameGained, worldData.difficulty ?? 2, currentQuest.rank?.rank || 1));
                
                // Champion combat log
                setCombatLog(prev => trackCombatLog(
                  prev,
                  `👑 CHAMPION: ${champResult.combatNarrative}`,
                  undefined,
                  undefined,
                  undefined,
                  { champion: champion.name, species: champion.species, minions: champion.minions.length }
                ));
                
                // Champion rewards on top of quest rewards
                setStats(s => ({
                  ...s,
                  gold: s.gold + champion.goldReward,
                  exp: s.exp + champion.expReward
                }));
                
                setActivities(prev => trackActivity(prev, "combat", `Defeated Champion: ${champion.name} (${champion.species}) with ${champion.minions.reduce((s, m) => s + m.count, 0)} minions`));
                
                const slayerTitle = getChampionSlayerTitle(championsDefeated + 1);
                
                toast({
                  title: `👑 Champion Defeated: ${champion.name}`,
                  description: `${champion.species} vanquished! +${champion.goldReward}g +${champion.expReward}xp +${scaleQuestFame(champResult.fameGained, worldData.difficulty ?? 2, currentQuest.rank?.rank || 1)} fame${slayerTitle ? ` | Title: ${slayerTitle}` : ''}`,
                  duration: 6000
                });

                const newTravel = travelToNewArea(updatedTravel, worldData, newLevel);
                setRunStats(r => ({ ...r, areasVisited: r.areasVisited + 1 }));
                
                // === AGING TICK: 1 year per area cleared ===
                // Pass current area danger so hostile bonds can betray/ambush in deadly lands
                const tickDanger = (updatedTravel.currentRegion?.dangerLevel ?? 0) + (updatedTravel.currentArea?.dangerModifier ?? 0);
                // Age active companions; remove dead; promote from reserve
                setCompanions(prevActive => {
                  if (isLoveQuest && !canRecruitDuringLoveQuest(loveQuest.stage)) return prevActive;
                  const { survivors, deaths } = ageRoster(prevActive, 1, tickDanger);
                  deaths.forEach(d => {
                    toast({
                      title: `${DEATH_CAUSE_ICON[d.cause] || "💀"} ${DEATH_CAUSE_TITLE[d.cause] || "Companion Lost"}`,
                      description: d.narrative,
                      duration: 7000,
                    });
                    setActivities(prev => trackActivity(prev, "relationship", d.narrative));
                  });
                  return survivors;
                });
                // Age reserve too; reserve companions face only natural lifespan (no field danger)
                setReserveCompanions(prevReserve => {
                  const { survivors, deaths } = ageRoster(prevReserve, 1, 0);
                  deaths.forEach(d => setActivities(prev => trackActivity(prev, "relationship", d.narrative)));
                  return survivors;
                });
                
                // Notify about area/region change
                if (newTravel.areasExplored === 1) {
                  // New region!
                  toast({
                    title: `🗺️ Entered New Region: ${newTravel.currentRegion.name}`,
                    description: `${newTravel.currentRegion.description} (Danger: ${newTravel.currentRegion.dangerLevel}/10)`,
                    duration: 5000
                  });
                } else {
                  toast({
                    title: `${getDirectionIcon(newTravel.direction)} Traveling ${newTravel.direction}`,
                    description: `Arrived at ${newTravel.currentArea.name} (${newTravel.currentArea.terrain})`,
                    duration: 3000
                  });
                }
                
                // Generate new quest for new area
                setCurrentQuest(generateQuest(worldData, newLevel, newTravel, fame));
                
                return newTravel;
              }
              
              // Generate quest in same area
              setCurrentQuest(generateQuest(worldData, newLevel, updatedTravel, fame));
              return updatedTravel;
            })());
            
            return {
              level: newLevel,
              exp: expResult.exp,
              expToNext: expResult.expToNext,
              gold: s.gold + adjustedGold,
              questsCompleted: s.questsCompleted + 1,
              enemiesDefeated: s.enemiesDefeated + enemiesKilled,
              treasureFound: s.treasureFound + treasureFound,
              shards: newShards,
              generation: s.generation,
              totalDeaths: s.totalDeaths
            };
          })());
          return 0;
        }
        // Apply terrain quest speed modifier
        const live = tickStateRef.current;
        const areaSpeedEffects = getAreaEffects(live.travelState.currentArea.features);
        const speedMod = 1 + areaSpeedEffects.questSpeedMod; // negative questSpeedMod = faster
        const lovePace = isLoveQuest && live.loveQuest.stage === "skirmish"
          ? Math.max(1, Math.sqrt(30 / live.loveQuest.timeLimitMinutes))
          : 1;
        return prev + (((100 / live.currentQuest.duration) * 0.4 * lovePace) / Math.max(0.3, speedMod));
      })();
      questProgressRef.current = nextProgress;
      setQuestProgress(nextProgress);
    }, 100);

    return () => clearInterval(interval);
  }, [worldData, isDead, shopName, toast]);

  // Campaign mode: end the run for real and write the full morgue file.
  const finishRun = (kind: "death" | "victory", cause: DeathCause | null, wound?: Wound, killer?: string) => {
    let log = generateDeathLog(cause, wound, kind === "death");
    if (kind === "victory") {
      log = log.replace("QUEST IDLE - DEATH LOG", `QUEST IDLE - CAMPAIGN VICTORY (${CAMPAIGN_HEIR_GOAL} HEIRS)`)
        .replace(/═+\nCAUSE OF DEATH[\s\S]*?(?=\n\n═)/, "");
    }
    log += buildCampaignSummary({
      kind, run: runStats, heirs: children.length, companions, reserve: reserveCompanions,
      fame, quests: stats.questsCompleted, level: stats.level, championsDefeated,
      killerName: kind === "death" ? killer ?? killerName : null,
      heirGoalLabel: heirProgress.label,
      revealedRandomaNames: kind === "death" ? randomaHistoryRef.current.map(c => c.name) : [],
    });
    log += buildRandomaMorgue(gameMode, kind, randomaHistoryRef.current, killer ?? killerName ?? cause?.killer, runStats.saves);
    if (cause) setDeathCause(cause);
    setRunEnd(kind);
    setDeathLog(log);
    setIsDead(true);
    if (loadMorgueExport() === "device") downloadMorgue(log, morgueFileName(character.name, kind));
    supabase.auth.getUser().then(({ data }) => {
      if (!data.user) return;
      supabase.from("death_logs").insert({
        user_id: data.user.id,
        character_name: character.name,
        generation: stats.generation || 1,
        log_data: { kind, text: log, level: stats.level, quests: stats.questsCompleted, heirs: children.length, mode: gameMode },
      }).then(({ error }) => { if (error) console.error("death log upload failed", error); });
    });
  };

  const handleDeath = (resolvedCause?: DeathCause, wound?: Wound, killer?: string) => {
    if (gameMode === "campaign") {
      const cause = resolvedCause || deathCause || generateRandomDeathCause({
        monsterName: lastEncounter?.monsterName,
        monsterRank: lastEncounter?.monsterRank,
        playerLevel: stats.level,
        location: currentQuest.name,
        activeStatus: statusEffects[0]?.name,
        questName: currentQuest.name,
      });
      finishRun("death", cause, wound, killer);
      return;
    }
    // Death-as-game-over is removed. The hero is immortal-by-narrative;
    // every "fatal" moment becomes a historical close-call entry in the log.
    const activeStatus = statusEffects.length > 0 ? statusEffects[0].name : undefined;
    const cause = deathCause || generateRandomDeathCause({
      monsterName: lastEncounter?.monsterName,
      monsterRank: lastEncounter?.monsterRank,
      playerLevel: stats.level,
      location: currentQuest.name,
      activeStatus,
      questName: currentQuest.name
    });

    const shortDesc = cause?.shortDesc || fateOutcome?.shortDesc || "A brush with oblivion";
    const fullDesc = cause?.fullDesc || fateOutcome?.description || "The hero should have died — yet the saga continues.";

    // Push into legendary/historical event ribbon
    setLegendaryEvents(prev => [
      createLegendaryEvent(`📜 HISTORICAL CLOSE CALL: ${shortDesc} — ${character.name} survived against all odds.`),
      ...prev,
    ].slice(0, 5));

    // Combat log entry for the morgue/codex of memorable moments
    setCombatLog(prev => trackCombatLog(
      prev,
      `📜 HISTORICAL CLOSE CALL — ${shortDesc}. ${fullDesc} The hero endures and the saga continues.`,
      0, 0, 0
    ));

    // Event ticker mention
    setEventLog(prev => [
      { text: `📜 ${character.name} survived: ${shortDesc}`, sentiment: 'positive' as const },
      ...prev,
    ].slice(0, 50));

    // Partial heal so the hero can keep going
    // (No HP system on the stats object — narrative survival only.)

    // Clear transient death state so future close-calls aren't tainted
    clearDeathCause();

    toast({
      title: `📜 ${shortDesc}`,
      description: <span className="text-event-positive">A historical close call — the hero endures.</span>,
      duration: 5000,
    });
  };
  handleDeathRef.current = handleDeath;
  victoryRef.current = () => finishRun("victory", null);

  
  const generateDeathLog = (causeArg?: DeathCause | null, woundArg?: Wound, revealRandoma = false) => {
    const deathCause = causeArg ?? deathCauseRecord;
    const fatalWound = woundArg ?? fatalWoundRecord;
    const companionList = companions.length > 0 
      ? companions.map(c => `  - ${revealRandoma && gameMode === "campaign" && c.randoma ? "R " : ""}${c.name} (Age: ${c.age || '?'}, ${c.relationshipName || 'Unknown'} ${Math.floor(c.relationship || 0)}/${c.bondCap || 10}, ${c.race} ${c.class}, Compatibility: ${c.compatibility ?? 'N/A'}, Alignment: ${c.alignment || 'Unknown'})`).join('\n')
      : '  None';
    
    const summonList = summons.length > 0
      ? summons.map(s => `  - ${s.name} (Power: ${s.power})`).join('\n')
      : '  None';
    
    const statusList = statusEffects.length > 0
      ? statusEffects.map(e => `  - ${e.icon} ${e.name}: ${e.description}`).join('\n')
      : '  None';
    
    const skillsList = lifeSkills.map(s => `  - ${s.name} (${s.rank}, ${s.experience} exp)`).join('\n');
    
    const materialsList = materials.length > 0
      ? materials.map(m => `  - ${m.name}: ${m.amount}`).join('\n')
      : '  None';
    
    // Romance diary section
    const romanceDiaryList = romanceDiary.length > 0
      ? romanceDiary.map(m => `  [Lv${m.level}] ${m.name} with ${m.companionName} (${m.companionRace})\n       "${m.description}"`).join('\n\n')
      : '  No romantic moments recorded';
    
    // Children section
    const childrenList = children.length > 0
      ? children.map(c => `  - ${c.name} (${c.gender}, ${c.heroRole || "legacy heir"} by champion)\n     Parents: ${c.parentName} (${c.parentRace}) & ${c.otherParentName} (${c.otherParentRace})\n     Traits: ${c.traits.join(', ')}`).join('\n\n')
      : '  No children';
    
    const marriageInfo = married ? `\nMarriage:\n  Spouse: ${married.name} (Age: ${married.age || '?'}, ${married.race}, Alignment: ${married.alignment})` : '';
    
    // Generate epitaph with death cause
    const epitaph = deathCause 
      ? generateEpitaph(character.name, deathCause, stats.level, stats.questsCompleted)
      : `Here lies ${character.name}\nCause of death unknown`;
    
    const fateDesc = fateOutcome ? `\nFate: ${fateOutcome.description}` : '';
    
    // ═══════════════════════════════════════════════════════════
    // GENERATE DETAILED DEATH NARRATIVE (3+ paragraphs)
    // ═══════════════════════════════════════════════════════════
    const narrativeContext = {
      characterName: character.name,
      characterClass: character.class,
      characterRace: character.race,
      characterAge: character.age,
      level: stats.level,
      questsCompleted: stats.questsCompleted,
      questName: currentQuest.name,
      deathCause,
      fatalWound,
      lastEncounter,
      combatLog,
      wounds,
      companions: companions.map(c => ({
        name: c.name,
        relationshipName: c.relationshipName,
        relationship: c.relationship
      })),
      alignment,
      weather,
      gold: stats.gold
    };
    
    const deathNarrative = generateDeathNarrative(narrativeContext);
    
    // Format last 5 battle actions
    const lastBattleActions = formatLastBattleActions(combatLog, 5);
    
    // Generate final moments description
    const finalMomentsSection = generateFinalMomentsSection(
      combatLog,
      wounds,
      fatalWound,
      deathCause,
      character.name
    );
    
    // Detailed death cause section
    const deathDetails = deathCause ? `
═══════════════════════════════════════════════════════════
CAUSE OF DEATH
═══════════════════════════════════════════════════════════

${epitaph}

Death Type: ${deathCause.cause.toUpperCase()}
${deathCause.killer ? `Killed By: ${deathCause.killer}` : ''}
${deathCause.damageType ? `Damage Type: ${deathCause.damageType}` : ''}
${deathCause.location ? `Location: ${deathCause.location}` : ''}
${deathCause.ironic ? '\n⚠️ THIS DEATH WAS PARTICULARLY EMBARRASSING ⚠️' : ''}
${fateDesc}` : '';
    
    return `═══════════════════════════════════════════════════════════
QUEST IDLE - DEATH LOG
═══════════════════════════════════════════════════════════

Character: ${character.name}
Age: ${character.age || 'Unknown'}
Gender: ${character.gender}
Race: ${character.race}
Class: ${character.class}
Alignment: ${alignment}
Generation: ${stats.generation}${marriageInfo}
${deathDetails}

═══════════════════════════════════════════════════════════
📜 THE FINAL TALE - A DETAILED ACCOUNT
═══════════════════════════════════════════════════════════

${deathNarrative}

═══════════════════════════════════════════════════════════
⚔️ FINAL BATTLE - LAST 5 ACTIONS
═══════════════════════════════════════════════════════════

The following actions were recorded in the moments before death:

${lastBattleActions}

═══════════════════════════════════════════════════════════
💀 FINAL MOMENTS
═══════════════════════════════════════════════════════════

${finalMomentsSection}

═══════════════════════════════════════════════════════════
💕 ROMANCE DIARY - SCENE UNLOCKS
═══════════════════════════════════════════════════════════

Companions Encountered: ${companions.length}
Deepest Relationship: ${companions.length > 0 ? Math.max(...companions.map(c => Math.floor(c.relationship || 0))) : 0}/10
Total Milestones Unlocked: ${romanceDiary.length}

Romance Milestones:
${romanceDiaryList}

═══════════════════════════════════════════════════════════
👶 CHILDREN & LEGACY
═══════════════════════════════════════════════════════════

${heirProgress.label}
${childrenList}

${hasOffspring && offspringData ? `\n🌟 HEIR AVAILABLE: ${offspringData.name} (${offspringData.gender}) can continue the adventure!` : ''}

═══════════════════════════════════════════════════════════
CHARACTER DETAILS
═══════════════════════════════════════════════════════════

Deity Worshipped:
  Name: ${deity.name}
  Domain: ${deity.domain}
  Personality: ${deity.personality}
  Alignment: ${deity.alignment}
  Favor: ${deity.favor}/100

Final Level: ${stats.level}
Final Stats:
  STR: ${character.stats.strength}  DEX: ${character.stats.dexterity}  CON: ${character.stats.constitution}
  INT: ${character.stats.intelligence}  WIS: ${character.stats.wisdom}  CHA: ${character.stats.charisma}
  LUCK: ${character.stats.luck}

Achievements:
  Quests Completed: ${stats.questsCompleted}
  Enemies Defeated: ${stats.enemiesDefeated}
  Gold Earned: ${stats.gold}
  Treasure Found: ${stats.treasureFound}
  Shards Collected: ${stats.shards}
  Total Deaths This Lineage: ${stats.totalDeaths + 1}

Equipment:
  Weapon: ${character.equipment.weapon}
  Shield: ${character.equipment.shield}
  Armor: ${character.equipment.armor}
  Head: ${character.equipment.head}
  Cloak: ${character.equipment.cloak}
  Boots: ${character.equipment.boots}
  Gauntlets: ${character.equipment.gauntlets}
  Ring 1: ${character.equipment.ring1}
  Ring 2: ${character.equipment.ring2}
  Amulet: ${character.equipment.amulet}
  Ammo: ${character.equipment.ammo}

Physical Skills:
${character.skills.map((s: string) => `  - ${s}`).join('\n')}

Magic Spells:
${character.spells.map((s: string) => `  - ${s}`).join('\n')}

Life Skills:
${skillsList}

Materials Collected:
${materialsList}

Active Status Effects:
${statusList}

Companions:
${companionList}

Summons:
${summonList}

═══════════════════════════════════════════════════════════
WOUND HISTORY
═══════════════════════════════════════════════════════════

${generateWoundSummary(wounds)}

═══════════════════════════════════════════════════════════
COMBAT HISTORY
═══════════════════════════════════════════════════════════

Monsters Slain:
${generateMonstersKilledLog(monstersKilled)}

Recent Combat Log:
${combatLog.slice(0, 10).map(c => `  ${c.description}${c.damage ? ` (${c.damage} dmg)` : ''}`).join('\n') || '  No combat recorded'}

Activity Summary:
${generateActivitySummary(activities)}

═══════════════════════════════════════════════════════════
WORLD STATE
═══════════════════════════════════════════════════════════

Last Weather: ${weather.name} - ${weather.description}

World Information:
  Name: ${worldData.name}
  Timeline: ${worldData.timeline}
  Terrain: ${worldData.terrain}
  Main Faction: ${worldData.mainFaction}
  Difficulty: ${['', 'Basic Quest', 'Adventurer', 'Hero\'s Trial', 'Legendary', 'Impossible', 'Cursed Quest'][worldData.difficulty || 2]}

Last Quest: ${currentQuest.name}

Death occurred at: ${new Date().toLocaleString()}

═══════════════════════════════════════════════════════════
"${deathCause?.ironic ? 'The bards will remember this... unfortunately.' : 'The adventure ends, but the legend lives on...'}"
═══════════════════════════════════════════════════════════`;
  };

  // Everything persisted to the save slot. The hook keeps it in a ref so
  // saves always write the latest state (no stale closures).
  const saveSnapshot = {
    character, stats, worldData, companions, treasure, married, hasOffspring, offspringData,
    children, romanceDiary, statusEffects, summons, eventLog, deity, alignment, weather,
    materials, lifeSkills, activities, monstersKilled, currentQuest, shopName, activeEffects,
    codex, combatLog, wounds, travelState, encounterState, activeRepairQuest, championsDefeated,
    simplifiedMode, fame, recentGrades, reserveCompanions, uniqueHeirMothers,
    favoriteCompanionName, rivalries, bondHistory, runStats, loveQuest, heirPath, randomaHistory: randomaHistoryRef.current,
    characterName: character.name,
    level: stats.level,
  };
  // Debounced quest/state save. The ticking clock deliberately stays out of this key,
  // otherwise a one-second tick can indefinitely postpone the one-second debounce.
  const saveKey = `${stats.questsCompleted}|${stats.level}|${stats.gold}|${companions.length}|${currentQuest?.name}|${fame}|${loveQuest.stage}|${loveQuest.soulmateName}|${loveQuest.overtures}|${heirPath}`;
  const performSave = useGameSave(saveSlot, saveSnapshot, isDead, saveKey);
  useEffect(() => {
    if (!isLoveQuest || isDead) return;
    const checkpoint = setInterval(performSave, 5000);
    return () => clearInterval(checkpoint);
  }, [isLoveQuest, isDead, performSave]);
  // Campaign deaths/victories free the slot; runs after the save hook's last flush.
  useEffect(() => {
    if (isDead) localStorage.removeItem(`quest-idle-slot-${saveSlot}`);
  }, [isDead, saveSlot]);

  const handleSave = () => {
    performSave();
    toast({ title: "Game Saved", description: `Saved to slot ${saveSlot}`, important: true });
  };

  const handleContinueAsOffspring = (heirOverride?: ChildInfo) => {
    const heir = heirOverride || offspringData;
    if (!heir) return;
    
    // Generate child character starting at age 18
    const childCharacter = generateCharacter(worldData, { startingAge: 18 });
    childCharacter.name = heir.name;
    childCharacter.gender = heir.gender;
    // Child inherits a mix of parent races (display as primary race from player)
    childCharacter.race = character.race;
    
    // Start fresh but keep generation count
    setCharacter(childCharacter);
    setStats({
      level: 1,
      exp: 0,
      expToNext: 100,
      gold: 0,
      questsCompleted: 0,
      enemiesDefeated: 0,
      treasureFound: 0,
      shards: 0,
      generation: stats.generation + 1,
      totalDeaths: stats.totalDeaths
    });
    setCompanions([]);
    setReserveCompanions([]);
    setUniqueHeirMothers([]);
    setFavoriteCompanionName(null);
    setTreasure(0);
    setMarried(null);
    setHasOffspring(false);
    setOffspringData(null);
    setChildren([]);
    setHeirPath("balanced");
    randomaHistoryRef.current = [];
    setRunStats(EMPTY_RUN_STATS);
    setKillerName(null);
    setRomanceDiary([]);
    setStatusEffects([]);
    setSummons([]);
    setEventLog([]);
    setDeity(generateDeity());
    setAlignment(getRandomAlignment());
    setWeather(getRandomWeather());
    setMaterials([]);
    setLifeSkills(generateRankedSkills(3));
    setActivities([]);
    setMonstersKilled([]);
    setCombatLog([]);
    setWounds([]);
    const newTravelState = initializeTravelState(worldData, 1);
    setTravelState(newTravelState);
    setEncounterState(initializeEncounterState());
    setCurrentQuest(generateQuest(worldData, 1, newTravelState, 0));
    setQuestProgress(0);
    setShowMap(false);
    resetDeath();
    setRunEnd(null);
    setChampionsDefeated(0);
    
    toast({
      title: "A New Generation Begins",
      description: `Playing as ${heir.name} (Age 18), Generation ${stats.generation + 1}`
    });
  };
  
  const handleShopPurchase = (item: ShopItem) => {
    if (stats.gold < item.price) return;

    // Deduct gold
    setStats(s => ({ ...s, gold: s.gold - item.price }));

    // Apply item effect based on type
    switch (item.type) {
      case 'stat_boost':
        setCharacter(c => {
          const newStats = { ...c.stats };
          if (item.effect.stat === 'all') {
            Object.keys(newStats).forEach(stat => {
              newStats[stat as keyof typeof newStats] += item.effect.value;
            });
          } else {
            newStats[item.effect.stat as keyof typeof newStats] += item.effect.value;
          }
          return { ...c, stats: newStats };
        });
        toast({
          title: "Stat Increased!",
          description: <span className="text-stat-increase">{item.name} applied</span>
        });
        break;

      case 'equipment':
        setCharacter(c => {
          const slot = item.effect.slot === 'ring' 
            ? (Math.random() < 0.5 ? 'ring1' : 'ring2') 
            : item.effect.slot;
          const newItem = `Enhanced ${c.equipment[slot]}`;
          
          // Track upgraded equipment in codex
          setCodex(prev => addDiscovery(prev, 'item', `${slot}_${newItem}`, 
            newItem, 
            `${slot} equipment - ${item.name}`,
            { slot, type: 'equipment', upgraded: true, source: 'shop' }
          ));
          
          return {
            ...c,
            equipment: {
              ...c.equipment,
              [slot]: newItem
            }
          };
        });
        toast({
          title: "Equipment Upgraded!",
          description: item.name
        });
        break;

      case 'consumable':
        switch (item.effect.type) {
          case 'exp_boost':
          case 'gold_boost':
          case 'shard_boost':
            setActiveEffects(prev => [...prev, {
              type: item.effect.type,
              endTime: Date.now() + item.effect.duration
            }]);
            toast({
              title: "Buff Active!",
              description: <span className="text-event-positive">{item.description}</span>,
              duration: 5000
            });
            break;

          case 'instant_quest':
            setQuestProgress(100);
            toast({
              title: "Quest Completed!",
              description: "Instant completion"
            });
            break;

          case 'reroll_quest':
            setCurrentQuest(generateQuest(worldData, stats.level, travelState, fame));
            setQuestProgress(0);
            toast({
              title: "Quest Re-rolled!",
              description: "New quest generated"
            });
            break;

          case 'death_save':
            setActiveEffects(prev => [...prev, { type: 'death_save' }]);
            toast({
              title: "Plot Armor Activated!",
              description: <span className="text-event-positive">You will survive the next death</span>,
              duration: 5000
            });
            break;

          case 'summon_companion': {
            if (isLoveQuest && !canRecruitDuringLoveQuest(loveQuest.stage)) {
              toast({ title: "💘 One heart, one fate", description: "LoveQuest allows only your original fated companion.", variant: "destructive" });
              break;
            }
            const activeFull = companions.length >= ACTIVE_COMPANION_SLOTS;
            const reserveFull = reserveCompanions.length >= RESERVE_COMPANION_SLOTS;
            if (activeFull && reserveFull) {
              toast({
                title: "Retinue Full!",
                description: `Max ${ACTIVE_COMPANION_SLOTS} active + ${RESERVE_COMPANION_SLOTS} reserve reached`,
                variant: "destructive"
              });
            } else {
              const characterWithSkills = { ...character, skills: lifeSkills };
              const newCompanion = generateCompanion(worldData, characterWithSkills, companions, fame, { recentGrades, level: stats.level, zonesVisited: runStats.areasVisited, wealth: stats.gold, dangerLevel: (travelState?.currentRegion?.dangerLevel ?? 0) + (travelState?.currentArea?.dangerModifier ?? 0) });
              const goesToReserve = activeFull;
              if (goesToReserve) {
                setReserveCompanions(r => [...r, newCompanion]);
              } else {
                setCompanions(c => [...c, newCompanion]);
              }
              
              setCodex(prev => addDiscovery(prev, 'companion', `${newCompanion.name}_${newCompanion.race}`, 
                newCompanion.name, 
                newCompanion.description,
                { race: newCompanion.race, class: newCompanion.class, gender: newCompanion.gender, alignment: newCompanion.alignment, compatibility: newCompanion.compatibility }
              ));
              
              const compatibilityDesc = newCompanion.compatibility >= 5 ? "highly compatible" :
                                       newCompanion.compatibility >= 3 ? "somewhat compatible" : "interested";
              
              toast({
                title: goesToReserve ? "🛖 Summoned to Reserve!" : "🌟 Companion Summoned!",
                description: <span className="text-stat-increase">{newCompanion.name} ({compatibilityDesc}) {goesToReserve ? "joined the reserve" : "joined the party"}! Bond Cap: {newCompanion.bondCap}{newCompanion.capLocked ? " 🔒 LOCKED — they will never warm to you" : ""}</span>,
                duration: 5000
              });
              
              setActivities(prev => trackActivity(prev, "relationship", `${newCompanion.name} was summoned (Compatibility: ${newCompanion.compatibility})`));
            }
            break;
          }

          case 'cleanse_debuffs':
            setStatusEffects(prev => prev.filter(e => e.type === 'good'));
            toast({
              title: "Debuffs Cleansed!",
              description: "All negative effects removed"
            });
            break;
            
        }
        break;

      case 'companion_gift':
        if (companions.length > 0) {
          const randomIndex = Math.floor(Math.random() * companions.length);
          const targetComp = companions[randomIndex];
          const giftCategory = item.effect.giftCategory || item.name;
          const isRepairGift = item.effect.isRepair || false;
          
          // Calculate gift effectiveness based on preference matching
          const giftResult = calculateGiftEffectiveness(
            giftCategory,
            targetComp.preferences || [],
            targetComp.relationship
          );
          
          // Repair gifts get bonus effectiveness on negative relationships
          let repairBonus = 1.0;
          if (isRepairGift && targetComp.relationship < 0) {
            repairBonus = 1.5 + (Math.abs(targetComp.relationship) * 0.1); // Up to 2.5x for deeply negative
          }
          
          const effectiveGain = item.effect.relationship * giftResult.multiplier * repairBonus;
          
          setCompanions(comps => comps.map((comp, i) => {
            if (i === randomIndex) {
              const bondCap = comp.bondCap || 10;
              const newRel = Math.min(bondCap, comp.relationship + effectiveGain);
              const newName = getRelationshipName(newRel);
              const oldName = getRelationshipName(comp.relationship);
              
              if (oldName !== newName && newRel > comp.relationship) {
                toast({
                  title: `${comp.name} relationship improved!`,
                  description: <span className="text-stat-increase">Now {newName}</span>
                });
              }
              
              return {
                ...comp,
                relationship: newRel,
                relationshipName: newName,
                questsSinceInteraction: 0,
              };
            }
            return comp;
          }));
          
          const gainText = effectiveGain >= 2 ? "greatly " : effectiveGain >= 1 ? "" : "slightly ";
          toast({
            title: `${giftResult.icon} Gift Given to ${targetComp.name}!`,
            description: <span className="text-stat-increase">{targetComp.name} {giftResult.reaction} (+{effectiveGain.toFixed(1)} bond)</span>
          });
          
          setActivities(prev => trackActivity(prev, "relationship", 
            `${giftResult.icon} Gave ${item.name} to ${targetComp.name} — ${giftResult.reaction} (+${effectiveGain.toFixed(1)})`
          ));
        } else {
          toast({
            title: "No Companions!",
            description: "You need companions to give gifts to",
            variant: "destructive"
          });
        }
        break;

      case 'special':
        switch (item.effect.type) {
          case 'random_status':
            const newEffect = getRandomStatusEffect();
            setStatusEffects(prev => [...prev, newEffect]);
            toast({
              title: `${newEffect.icon} ${newEffect.name}!`,
              description: newEffect.description
            });
            break;

          case 'good_status':
            const goodEffect = getRandomStatusEffect('good');
            setStatusEffects(prev => [...prev, goodEffect]);
            toast({
              title: `${goodEffect.icon} ${goodEffect.name}!`,
              description: goodEffect.description
            });
            break;

          case 'refresh_shop':
            toast({
              title: "Shop Refreshed!",
              description: "New items available"
            });
            break;

          case 'level_up':
            setStats(s => ({
              ...s,
              level: s.level + 1,
              exp: 0,
              expToNext: nextExpToNext(s.expToNext)
            }));
            toast({
              title: "Level Up!",
              description: <span className="text-stat-increase">Gained a level instantly!</span>
            });
            break;

          case 'mystery':
            const mysteryEffects = [
              () => {
                setStats(s => ({ ...s, gold: s.gold + 2000 }));
                toast({ title: "💰 Jackpot!", description: "+2000 gold!" });
              },
              () => {
                setStats(s => ({ ...s, gold: Math.max(0, s.gold - 500) }));
                toast({ title: "💸 Cursed!", description: <span className="text-stat-loss">-500 gold</span> });
              },
              () => {
                const allStats = ['strength', 'dexterity', 'constitution', 'intelligence', 'wisdom', 'charisma', 'luck'];
                const randomStat = allStats[Math.floor(Math.random() * allStats.length)];
                setCharacter(c => ({
                  ...c,
                  stats: { ...c.stats, [randomStat]: c.stats[randomStat as keyof typeof c.stats] + 5 }
                }));
                toast({ title: "✨ Blessed!", description: <span className="text-stat-increase">+5 {randomStat}</span> });
              },
              () => {
                setStats(s => ({ ...s, level: s.level + 2, exp: 0 }));
                toast({ title: "🎆 Power Surge!", description: <span className="text-stat-increase">+2 levels!</span> });
              },
              () => {
                const badEffect = getRandomStatusEffect('bad');
                setStatusEffects(prev => [...prev, badEffect]);
                toast({ title: "💀 Cursed!", description: <span className="text-event-negative">{badEffect.name}</span> });
              }
            ];
            mysteryEffects[Math.floor(Math.random() * mysteryEffects.length)]();
            break;

          case 'deity_favor':
            setDeity(d => ({ ...d, favor: Math.min(100, d.favor + item.effect.value) }));
            toast({
              title: "Deity Favor Increased!",
              description: <span className="text-stat-increase">+{item.effect.value} favor</span>
            });
            break;

          case 'shift_alignment':
            const newAlignment = shiftAlignment(alignment);
            setAlignment(newAlignment);
            toast({
              title: "Alignment Shifted!",
              description: `Now ${newAlignment}`
            });
            break;
        }
        break;
    }
  };

  const handleShopRefresh = () => {
    if (stats.gold >= 100) {
      setStats(s => ({ ...s, gold: s.gold - 100 }));
      toast({
        title: "Shop Refreshed",
        description: "New inventory available"
      });
    }
  };

  loveQuestTimeoutRef.current = () => {
    const current = loveQuestRef.current;
    if (!isLoveQuest || current.stage !== "skirmish") return;
    setDeathLog(buildLoveQuestTimeoutLog(character.name, current.soulmateName, current.overtures));
    setRunEnd("timeout");
    setIsDead(true);
  };

  // Reaching Bond 10 by quests, gifts or overtures stops the clock and opens Part 2.
  useEffect(() => {
    const fated = companions[0];
    if (!isLoveQuest || loveQuest.stage !== "skirmish" || !fated || fated.relationship < 10 || soulmateVictoryRef.current) return;
    soulmateVictoryRef.current = true;
    const next: LoveQuestState = { ...loveQuestRef.current, stage: "soulmate", soulmateName: fated.name };
    loveQuestRef.current = next;
    setLoveQuest(next);
    if (!married) setMarried(fated);
    if (children.length === 0) {
      const child = generateChild(character.name, character.race, fated.name, fated.race,
        nextHeirRole(character.gender, heirPath, children));
      setChildren([child]);
      setOffspringData(child);
      setHasOffspring(true);
    }
    setLoveCelebration("soulmate");
    setLegendaryEvents(prev => [createLegendaryEvent(`💍 LOVEQUEST VICTORY: ${fated.name} is ${character.name}'s one true soulmate!`), ...prev].slice(0, 5));
    setActivities(prev => trackActivity(prev, "relationship", `💍 LoveQuest victory: Bond 10 with ${fated.name}. The Love Campaign is now available.`));
  }, [isLoveQuest, loveQuest.stage, companions, children.length, character.name, character.race, married]);

  const handleBeginDynasty = () => {
    const next: LoveQuestState = { ...loveQuestRef.current, stage: "dynasty" };
    loveQuestRef.current = next;
    setLoveQuest(next);
    setLoveCelebration(null);
    toast({ title: "👑 Love Campaign Begun", description: `Build a ${DYNASTY_HEIR_GOAL}-heir dynasty with ${companions[0]?.name || loveQuest.soulmateName}.`, important: true, duration: 8000 });
  };

  const dynastyProgress = getDynastyProgress(character.class, fame, stats.level, heirProgress.credited);

  // Finish after the birth batch renders so reports include every heir.
  useEffect(() => {
    if (gameMode === "campaign" && !isDead && heirProgress.ready) victoryRef.current();
  }, [gameMode, isDead, heirProgress.ready]);

  const handleRetire = () => {
    if (!dynastyProgress.canRetire || !children[0]) return;
    setLoveCelebration("dynasty");
  };

  const handleBeginSuccession = () => {
    const firstChild = children[0];
    if (!dynastyProgress.canRetire || !firstChild) return;
    const founderName = character.name;
    const founderTitle = dynastyProgress.title;
    handleContinueAsOffspring(firstChild);
    setFame(0);
    setRecentGrades([]);
    const next: LoveQuestState = {
      ...createLoveQuestState(loveQuest.timeLimitMinutes),
      stage: "succession",
      remainingMs: 0,
      dynastyFounded: true,
      founderName,
      founderTitle,
    };
    loveQuestRef.current = next;
    setLoveQuest(next);
    setLoveCelebration(null);
    toast({ title: `👑 Generation ${stats.generation + 1}: ${firstChild.name}`, description: "The first heir leaves home to carve their own path.", important: true, duration: 9000 });
  };
  
  if (isDead) {
    const kind = runEnd ?? "death";
    const fileName = morgueFileName(character.name, kind);
    const timedOut = kind === "timeout";
    return (
      <Card className="p-8 space-y-4 text-center">
        {kind === "victory" ? <Crown className="w-16 h-16 mx-auto text-primary" /> : timedOut ? <Heart className="w-16 h-16 mx-auto text-destructive" /> : <Skull className="w-16 h-16 mx-auto text-destructive" />}
        <h2 className={`text-2xl font-bold ${kind === "victory" ? "text-primary" : "text-destructive"}`}>
          {kind === "victory" ? `Campaign Victory — ${CAMPAIGN_HEIR_GOAL} Heirs!` : timedOut ? "LoveQuest — Time's Up" : "Game Over"}
        </h2>
        <p className="text-muted-foreground">
          {timedOut
            ? "The skirmish ended before Bond 10. This save slot is free for another attempt."
            : loadMorgueExport() === "device" ? "Your morgue file was saved to this device." : "Save your morgue file below."}
        </p>
        <div className="flex flex-wrap gap-2 justify-center">
          <Button size="sm" variant="secondary" onClick={() => downloadMorgue(deathLog, fileName)}>Download .txt</Button>
          <Button size="sm" variant="secondary" onClick={() => saveMorgueAs(deathLog, fileName)}>Save as…</Button>
          <Button size="sm" variant="outline" onClick={() => { navigator.clipboard?.writeText(deathLog); toast({ title: timedOut ? "LoveQuest record copied" : "Morgue copied", important: true }); }}>Copy</Button>
        </div>
        {gameMode === "campaign" && (
          <CampaignProgress kind={kind === "victory" ? "victory" : "death"} run={runStats} heirs={children.length} companions={companions} reserve={reserveCompanions}
            fame={fame} quests={stats.questsCompleted} level={stats.level} championsDefeated={championsDefeated}
            killerName={kind === "death" ? killerName : null} heirGoalLabel={heirProgress.label}
            revealedRandomaNames={kind === "death" ? randomaHistoryRef.current.map(c => c.name) : []} />
        )}
        <pre className="text-xs text-left bg-muted p-4 rounded max-h-[60vh] overflow-y-auto whitespace-pre-wrap">
          {deathLog}
        </pre>
        <div className="flex gap-2 justify-center">
          {hasOffspring && offspringData && kind === "death" && (
            <Button onClick={() => handleContinueAsOffspring()} variant="default">
              Continue as {offspringData.name}
            </Button>
          )}
          <Button onClick={onBack} variant={hasOffspring && kind === "death" ? "outline" : "default"}>
            Return to Menu
          </Button>
        </div>
      </Card>
    );
  }

  return (
    <Card className="p-0 space-y-0 max-h-[90vh] overflow-y-auto">
      {/* Event Ticker - Godville style at top */}
      {userSettings.showEventTicker && (
        <EventTicker 
          weather={weather}
          statusEffects={statusEffects}
          eventLog={eventLog}
          recentEvents={legendaryEvents}
        />
      )}

      
      <div className="p-4 space-y-4">
      <div className="flex items-center justify-between">
        <Button variant="ghost" size="icon" onClick={onBack} aria-label="Back to menu">
          <ChevronLeft className="h-5 w-5" />
        </Button>
        <h2 className="text-xl font-bold">{worldData.name}</h2>
        <div className="flex gap-2 items-center">
          <div className="flex items-center gap-1" title={simplifiedMode ? "Switch to detailed view" : "Switch to simplified view"}>
            {simplifiedMode ? <EyeOff className="h-4 w-4 text-muted-foreground" /> : <Eye className="h-4 w-4 text-muted-foreground" />}
            <Switch 
              checked={simplifiedMode} 
              onCheckedChange={setSimplifiedMode}
              className="scale-75"
            />
          </div>
          <Button variant="ghost" size="icon" onClick={() => setIsCodexOpen(true)} title="Discovery Codex">
            <BookOpen className="h-5 w-5" />
          </Button>
          <Button variant="ghost" size="icon" onClick={() => setIsShopOpen(true)}>
            <ShoppingCart className="h-5 w-5" />
          </Button>
          <Button variant="ghost" size="icon" onClick={handleSave}>
            <Save className="h-5 w-5" />
          </Button>
        </div>
      </div>

      {/* Character Header - Always visible */}
      <div className="space-y-2">
        <div className="flex justify-between text-sm">
          <span className="font-semibold">{character.name}</span>
          <span className="text-muted-foreground">Lv.{stats.level}</span>
        </div>
        <div className="text-xs text-muted-foreground">
          {character.race} {character.class}{character.secondClass ? ` / ${character.secondClass}` : ''}
        </div>
        <div className="flex items-center gap-2 text-xs">
          <span className="text-muted-foreground">Difficulty: {worldData.difficulty === 6 ? "Cursed Quest" : ""}</span>
          <div className="flex gap-0.5">
            {Array.from({ length: 6 }).map((_, i) => {
              const difficulty = worldData.difficulty || 2;
              const difficultyColors = ["", "text-green-500", "text-blue-500", "text-yellow-500", "text-orange-500", "text-red-500", "text-destructive"];
              return (
                <Star
                  key={i}
                  className={`w-3 h-3 ${
                    i < difficulty
                      ? `${difficultyColors[difficulty]} fill-current`
                      : "text-muted-foreground"
                  }`}
                />
              );
            })}
          </div>
        </div>
        <Progress value={(stats.exp / stats.expToNext) * 100} className="h-2" />
      </div>

      {gameMode !== "perpetual" && <HeirGoalPanel gender={character.gender} path={heirPath}
        heirs={children} onChange={setHeirPath} />}

      {isLoveQuest && (
        <LoveQuestPanel
          state={loveQuest}
          soulmate={companions[0] || null}
          children={children}
          fame={fame}
          level={stats.level}
          className={character.class}
          heirCredit={heirProgress.credited}
          onBeginDynasty={handleBeginDynasty}
          onRetire={handleRetire}
        />
      )}

      {worldData.difficulty === 6 && (
        <div className="rounded-lg border border-destructive/40 bg-destructive/5 p-3 space-y-1">
          <div className="font-bold text-destructive">🎭 Curse of the Randoma</div>
          <p className="text-xs text-muted-foreground">Any face, any species, any bond. Fame, fortune, feats, travels, class, and your retinue draw unwanted attention—but a Randoma encounter is never guaranteed. Love can become real; hatred can become lethal. Clues never prove an identity.</p>
        </div>
      )}

      {/* Stats Summary - Always visible */}
      <div className="grid grid-cols-3 gap-2 text-sm">
        <div className="bg-muted p-2 rounded">
          <div className="text-muted-foreground">Gold</div>
          <div className="font-bold text-accent">{stats.gold}</div>
        </div>
        <div className="bg-muted p-2 rounded">
          <div className="text-muted-foreground">Quests</div>
          <div className="font-bold text-primary">{stats.questsCompleted}</div>
        </div>
        <div className="bg-muted p-2 rounded">
          <div className="text-muted-foreground text-xs">Shards (Rare!)</div>
          <div className="font-bold text-primary text-xs">{stats.shards}/{getShardsNeededForSummon()}</div>
          <Progress value={(stats.shards / getShardsNeededForSummon()) * 100} className="h-1 mt-1" />
        </div>
      </div>
      
      {stats.generation > 1 && (
        <div className="text-xs text-center text-muted-foreground">
          Generation {stats.generation}
        </div>
      )}

      {/* Simplified Mode: Core Stats */}
      {simplifiedMode && (
        <div className="space-y-2">
          <div className="text-sm font-semibold">Core Stats</div>
          <div className="grid grid-cols-4 gap-1 text-xs">
            <div className="bg-muted p-1 rounded">STR: {character.stats.strength}</div>
            <div className="bg-muted p-1 rounded">DEX: {character.stats.dexterity}</div>
            <div className="bg-muted p-1 rounded">CON: {character.stats.constitution}</div>
            <div className="bg-muted p-1 rounded">INT: {character.stats.intelligence}</div>
            <div className="bg-muted p-1 rounded">WIS: {character.stats.wisdom}</div>
            <div className="bg-muted p-1 rounded">CHA: {character.stats.charisma}</div>
            <div className="bg-muted p-1 rounded">LUK: {character.stats.luck}</div>
          </div>
        </div>
      )}

      {/* Location - Simplified in simplified mode */}
      {simplifiedMode ? (
        <div className="bg-muted p-3 rounded">
          <div className="flex items-center gap-2 text-sm">
            <Compass className="w-4 h-4" />
            <span className={`font-medium ${getRegionDangerColor(travelState.currentRegion.dangerLevel)}`}>
              {travelState.currentRegion.name}
            </span>
            <span className="text-muted-foreground">→</span>
            <span>{travelState.currentArea.name}</span>
          </div>
        </div>
      ) : (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <div className="text-sm font-semibold flex items-center gap-1">
              <Compass className="w-4 h-4" /> Location
            </div>
            <Button 
              variant="ghost" 
              size="sm" 
              className="h-6 px-2"
              onClick={() => setShowMap(!showMap)}
            >
              <Map className="w-3 h-3 mr-1" /> {showMap ? 'Hide' : 'Map'}
            </Button>
          </div>
        
          <div className="bg-muted p-3 rounded space-y-2">
            <div className="flex justify-between items-start">
              <div>
                <div className={`font-medium ${getRegionDangerColor(travelState.currentRegion.dangerLevel)}`}>
                  {travelState.currentRegion.name}
                </div>
                <div className="text-xs text-muted-foreground">{travelState.currentRegion.type}</div>
              </div>
              <div className="text-right">
                <Badge variant="outline" className="text-xs">
                  Danger: {travelState.currentRegion.dangerLevel}/10
                </Badge>
              </div>
            </div>
            
            <div className="border-t border-border pt-2">
              <div className="flex items-center gap-2 text-sm">
                <span>{getDirectionIcon(travelState.direction)}</span>
                <span className="font-medium">{travelState.currentArea.name}</span>
              </div>
              <div className="text-xs text-muted-foreground mt-1">
                {travelState.currentArea.terrain}
              </div>
              {travelState.currentArea.features.length > 0 && (
                <div className="flex flex-wrap gap-1 mt-2">
                  {travelState.currentArea.features.map((feature, i) => {
                    const fData = getFeatureData(feature);
                    const effectColor = fData ? getFeatureEffectColor(fData.effectType) : "text-muted-foreground";
                    const effectBg = fData ? getFeatureEffectBg(fData.effectType) : "bg-muted/50 border-border";
                    return (
                      <span 
                        key={i} 
                        className={`text-xs px-1.5 py-0.5 rounded border ${effectBg} ${effectColor}`}
                        title={fData ? `${fData.description}` : feature}
                      >
                        {fData?.icon} {feature}
                      </span>
                    );
                  })}
                </div>
              )}
              {/* Show active area effects summary */}
              {(() => {
                const fx = getAreaEffects(travelState.currentArea.features);
                const effects: string[] = [];
                if (fx.expMultiplier !== 1) effects.push(`EXP ×${fx.expMultiplier.toFixed(1)}`);
                if (fx.goldMultiplier !== 1) effects.push(`Gold ×${fx.goldMultiplier.toFixed(1)}`);
                if (fx.healPerTick > 0) effects.push(`+${fx.healPerTick} HP/quest`);
                if (fx.healPerTick < 0) effects.push(`${fx.healPerTick} HP/quest`);
                if (fx.questSpeedMod < 0) effects.push(`Quests ${Math.abs(Math.round(fx.questSpeedMod * 100))}% faster`);
                if (fx.questSpeedMod > 0) effects.push(`Quests ${Math.round(fx.questSpeedMod * 100)}% slower`);
                if (fx.totalDangerMod !== 0) effects.push(`Danger ${fx.totalDangerMod > 0 ? '+' : ''}${fx.totalDangerMod}`);
                if (effects.length === 0) return null;
                return (
                  <div className="text-xs text-muted-foreground mt-1 italic">
                    ⚡ {effects.join(' • ')}
                  </div>
                );
              })()}
            </div>
            
            <div className="text-xs text-muted-foreground flex justify-between border-t border-border pt-2">
              <span>📍 Areas explored: {travelState.areasExplored}</span>
              <span>🚶 Distance: {travelState.distanceTraveled}</span>
            </div>
          </div>
          
          {showMap && (
            <div className="bg-background border border-border rounded p-2">
              <div className="text-xs font-semibold mb-2 text-center">Region Map</div>
              <div className="grid grid-cols-5 gap-1">
                {generateMapOverlay(travelState).flat().map((tile, i) => (
                  <div 
                    key={i}
                    className={`w-8 h-8 flex items-center justify-center text-sm rounded ${
                      tile.current ? 'bg-primary/30 border-2 border-primary' : 
                      tile.explored ? 'bg-muted' : 'bg-muted/30'
                    }`}
                    title={tile.explored ? `${tile.type} (Danger: ${tile.dangerLevel})` : 'Unexplored'}
                  >
                    {getMapTileIcon(tile)}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
      {/* Fame & Performance */}
      <div className="space-y-2">
        <div className="text-sm font-semibold flex items-center justify-between">
          <span>Fame & Reputation</span>
          <span className={`text-xs ${getFameTitle(fame).color}`}>
            {getFameTitle(fame).title} ({fame})
          </span>
        </div>
        {lastPerformance && (
          <div className={`text-xs p-2 rounded bg-muted flex items-center justify-between`}>
            <span className="text-muted-foreground">Last Quest:</span>
            <span className={lastPerformance.color}>
              {lastPerformance.icon} {lastPerformance.name} ({lastPerformance.grade}/10)
            </span>
          </div>
        )}
      </div>

      <div className="space-y-2">
        <div className="text-sm font-semibold">Current Quest</div>
        <div className={`p-3 rounded space-y-2 ${currentQuest.rank?.bgColor || 'bg-muted'}`}>
          <div className="flex items-start justify-between gap-2">
            <div className="flex-1">
              <div className={`font-medium ${currentQuest.rank?.color || ''}`}>
                {currentQuest.fullTitle || currentQuest.name}
              </div>
              <Badge 
                variant="outline" 
                className={`text-xs mt-1 ${currentQuest.rank?.color || ''}`}
              >
                [{currentQuest.rank?.name || 'Unknown'}] Rank {currentQuest.rank?.rank || '?'}
              </Badge>
            </div>
          </div>
          <div className="text-xs text-muted-foreground">{currentQuest.description}</div>
          <Progress value={questProgress} />
          <div className="flex justify-between text-xs">
            <span className="text-stat-increase">+{currentQuest.goldReward} gold</span>
            <span className="text-stat-increase">+{currentQuest.expReward} exp</span>
          </div>
          {(() => {
            if (isLoveQuest && !canRecruitDuringLoveQuest(loveQuest.stage)) return null;
            let gains: Record<string, number> = {};
            try { gains = currentQuest.rank ? calculateAffinityGains(currentQuest) : {}; } catch { gains = {}; }
            const list = Object.entries(gains).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
            if (!list.length) return null;
            return (
              <div className="flex flex-wrap items-center gap-1 text-xs">
                <Sparkles className="w-3 h-3 text-primary" />
                <span className="text-muted-foreground">Companion:</span>
                {list.map(([k, v]) => (
                  <span key={k} className="rounded bg-background/60 px-1.5 py-0.5 text-stat-increase">+{Math.max(1, Math.round(v))} {k}</span>
                ))}
              </div>
            );
          })()}
          {lastPerformance && (
            <div className="text-xs text-muted-foreground text-center">
              Reward modifier: ×{lastPerformance.rewardMultiplier.toFixed(1)}
            </div>
          )}
        </div>
      </div>

      {/* Companion Encounter System - Only in detailed mode */}
      {!simplifiedMode && (!isLoveQuest || canRecruitDuringLoveQuest(loveQuest.stage)) && (companions.length < ACTIVE_COMPANION_SLOTS || reserveCompanions.length < RESERVE_COMPANION_SLOTS) && (
        <div className="space-y-2">
          <div className="text-sm font-semibold flex items-center gap-1">
            <Sparkles className="w-4 h-4" /> Companion Encounters
          </div>
          <div className="bg-muted p-2 rounded space-y-2">
            {encounterState.activeEncounter ? (
              <div className="bg-primary/10 p-2 rounded space-y-1">
                <div className="text-xs font-medium text-primary">
                  🌟 {encounterState.activeEncounter.name}
                </div>
                <div className="text-xs text-muted-foreground">
                  {encounterState.activeEncounter.description}
                </div>
                <Progress value={encounterState.encounterProgress} className="h-2" />
                <div className="text-xs text-muted-foreground">
                  Progress: {Math.floor(encounterState.encounterProgress)}% | Preference: {encounterState.activeEncounter.requiredPreference}
                </div>
              </div>
            ) : (
              <div className="text-xs text-muted-foreground">
                <div>Complete quests to build affinity and trigger special encounters!</div>
                <div className="mt-1">
                  Quests until eligible: {Math.max(0, 15 - encounterState.questsSinceLastCompanion)}
                </div>
              </div>
            )}
            
            <div className="space-y-1">
              <div className="text-xs font-medium">Building Affinity:</div>
              <div className="flex flex-wrap gap-1">
                {getTopAffinities(encounterState.affinity, 5).map(({ preference, value }) => (
                  <span
                    key={preference}
                    className={`text-xs px-2 py-0.5 rounded ${
                      value >= 25 ? 'bg-green-500/20 text-green-500' :
                      value >= 15 ? 'bg-yellow-500/20 text-yellow-500' :
                      'bg-muted-foreground/20 text-muted-foreground'
                    }`}
                    title={`${value.toFixed(1)} affinity points`}
                  >
                    {preference}: {Math.floor(value)}
                  </span>
                ))}
              </div>
              <div className="text-xs text-muted-foreground italic">
                (25+ affinity triggers encounters)
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Detailed-only sections */}
      {!simplifiedMode && (
        <>
          <div className="space-y-2">
            <div className="text-sm font-semibold">Equipment</div>
            <div className="space-y-1 text-xs">
              {Object.entries(character.equipment).map(([slot, item]) => (
                <div key={slot} className={`p-2 rounded flex justify-between ${item ? 'bg-muted' : 'bg-muted/30 border border-dashed border-muted-foreground/20'}`}>
                  <span className="text-muted-foreground capitalize">{slot}</span>
                  <span className={item ? '' : 'text-muted-foreground/40 italic'}>{item ? (item as string) : '🔒 Locked'}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-sm font-semibold">Stats</div>
            <div className="grid grid-cols-4 gap-1 text-xs">
              <div className="bg-muted p-1 rounded">STR: {character.stats.strength}</div>
              <div className="bg-muted p-1 rounded">DEX: {character.stats.dexterity}</div>
              <div className="bg-muted p-1 rounded">CON: {character.stats.constitution}</div>
              <div className="bg-muted p-1 rounded">INT: {character.stats.intelligence}</div>
              <div className="bg-muted p-1 rounded">WIS: {character.stats.wisdom}</div>
              <div className="bg-muted p-1 rounded">CHA: {character.stats.charisma}</div>
              <div className="bg-muted p-1 rounded">LUK: {character.stats.luck}</div>
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-sm font-semibold">Equipment</div>
            {(() => {
              const slotIcons: Record<string, string> = { weapon: '⚔️', shield: '🛡️', armor: '🦺', head: '👑', cloak: '🧥', boots: '👢', gauntlets: '🥊', ring1: '💍', ring2: '💍', amulet: '📿', ammo: '🎯' };
              return (
                <div className="grid grid-cols-2 gap-1 text-xs">
                  {Object.entries(character.equipment).map(([slot, item]) => (
                    <div 
                      key={slot}
                      className={`p-1 rounded truncate ${item ? 'bg-muted' : 'bg-muted/20 border border-dashed border-muted-foreground/20 text-muted-foreground/40 italic'}`}
                      title={item ? (item as string) : `${slot} - Locked`}
                    >
                      {slotIcons[slot] || '📦'} {item ? (item as string) : `🔒 ${slot}`}
                    </div>
                  ))}
                </div>
              );
            })()}
          </div>

          <div className="space-y-2">
            <div className="text-sm font-semibold flex justify-between">
              <span>Physical Skills</span>
              <span className="text-xs text-muted-foreground font-normal">{character.skills.length}/{getClassConfig(character.class).maxSkills}</span>
            </div>
            <div className="flex flex-wrap gap-1">
              {character.skills.length === 0 && (
                <span className="text-xs text-muted-foreground/40 italic">None yet — keep adventuring!</span>
              )}
              {character.skills.map((skill: string) => (
                <span key={skill} className="bg-primary/20 text-primary px-2 py-1 rounded text-xs">
                  {skill}
                </span>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-sm font-semibold flex justify-between">
              <span>Magic Spells</span>
              <span className="text-xs text-muted-foreground font-normal">{character.spells.length}/{getClassConfig(character.class).maxSpells}</span>
            </div>
            <div className="flex flex-wrap gap-1">
              {character.spells.length === 0 && (
                <span className="text-xs text-muted-foreground/40 italic">None yet — keep adventuring!</span>
              )}
              {character.spells.map((spell: any, i: number) => (
                <span 
                  key={i} 
                  className="bg-accent/20 text-accent px-2 py-1 rounded text-xs"
                  title={`Save: ${spell.save} | Fail: ${(spell.failChance * 100).toFixed(0)}%`}
                >
                  {spell.name}
                </span>
              ))}
            </div>
          </div>
        </>
      )}

      {/* Simplified Mode: Highest Bonded Companion Only */}
      {simplifiedMode && companions.length > 0 && (() => {
        const highestBonded = [...companions].sort((a, b) => (b.relationship || 0) - (a.relationship || 0))[0];
        const bondCap = highestBonded.bondCap || 10;
        return (
          <div className="bg-muted p-3 rounded">
            <div className="flex items-center gap-2 text-sm font-semibold mb-2">
              <Heart className="w-4 h-4" /> Top Companion
            </div>
            <div className="flex justify-between items-center">
              <div>
                <div className="font-medium" style={{ color: getBondColor(highestBonded.relationship || 0).color, textShadow: `0 0 8px ${getBondColor(highestBonded.relationship || 0).glow}` }}>
                  {highestBonded.name}
                </div>
                <div className="text-xs text-muted-foreground">{highestBonded.race} {highestBonded.class}</div>
              </div>
              <div className="text-right">
                <span
                  className="text-xs px-2 py-1 rounded font-semibold"
                  style={{
                    color: getBondColor(highestBonded.relationship || 0).color,
                    backgroundColor: getBondColor(highestBonded.relationship || 0).glow,
                    boxShadow: `inset 0 0 8px ${getBondColor(highestBonded.relationship || 0).glow}`,
                    border: `1px solid ${getBondColor(highestBonded.relationship || 0).color}`,
                  }}
                >
                  {highestBonded.relationshipName} ({Math.floor(highestBonded.relationship || 0)}/{bondCap})
                </span>
              </div>
            </div>
            <Progress value={(highestBonded.relationship / bondCap) * 100} className="h-1 mt-2" />
          </div>
        );
      })()}

      {/* Simplified Mode: Weather (always visible) */}
      {simplifiedMode && (
        <div className="bg-muted p-3 rounded">
          <div className="flex items-center gap-2">
            <Cloud className="w-4 h-4" />
            <span className="font-medium">{weather.icon} {weather.name}</span>
          </div>
          <div className="text-xs text-muted-foreground mt-1">{weather.effect}</div>
        </div>
      )}

      {/* Detailed Mode: Full Companions List */}
      {!simplifiedMode && companions.length > 0 && (
        <div className="space-y-2">
          <div className="text-sm font-semibold flex items-center gap-1">
            <Heart className="w-4 h-4" /> {isLoveQuest && !canRecruitDuringLoveQuest(loveQuest.stage)
              ? `Fated Companion (${companions.length}/1) · Dynasty ${Math.min(children.length, DYNASTY_HEIR_GOAL)}/${DYNASTY_HEIR_GOAL}`
              : `Active Companions (${companions.length}/${ACTIVE_COMPANION_SLOTS}) · Reserve ${reserveCompanions.length}/${RESERVE_COMPANION_SLOTS} · Lineages ${children.length} ∞`}
          </div>
          <div className="space-y-2">
            {companions.map((comp, i) => {
              const bondCap = comp.bondCap || 10;
              const compatibility = comp.compatibility !== undefined ? comp.compatibility : 'N/A';
              const role = inferCompanionRole(comp);
              const roleIcon = getRoleIcon(role);
              const bond = typeof comp.relationship === "number" ? comp.relationship : 0;
              const inRivalry = rivalries.some(r => !r.resolution && (r.nameA === comp.name || r.nameB === comp.name));
              return (
                <div key={i} className="bg-muted p-2 rounded space-y-1">
                  <div className="flex justify-between items-start">
                    <div>
                      <div className="font-medium text-sm flex items-center gap-1">
                        <span style={{ color: getBondColor(bond).color, textShadow: `0 0 8px ${getBondColor(bond).glow}` }}>
                          {comp.name}
                        </span>
                        <span className="text-xs px-1.5 py-0.5 rounded bg-accent/20 text-accent" title={`${role} role`}>
                          {roleIcon} {role}
                        </span>
                        {inRivalry && (
                          <span className="text-xs px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-500" title="In active rivalry">
                            ⚡ Rival
                          </span>
                        )}
                        {comp.capLocked && (
                          <span className="text-xs px-1.5 py-0.5 rounded bg-destructive/20 text-destructive" title="Locked cap — this bond can never exceed 1, and sours quickly if ignored">
                            🔒 Locked
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-muted-foreground">{comp.description}</div>
                      {worldData.difficulty === 6 && comp.uncertainClue && (
                        <p className="mt-1 text-xs text-muted-foreground italic">🎭 {comp.uncertainClue}</p>
                      )}
                      {comp.metReputation && (
                        <div className="text-xs text-muted-foreground">
                          Met at Lv{comp.metAtLevel} · Danger {comp.metAtDanger} · Reputation: {comp.metReputation}
                        </div>
                      )}

                    </div>
                    <div className="text-right">
                      <span
                        className="text-xs px-2 py-1 rounded block mb-1 font-semibold"
                        style={{
                          color: getBondColor(bond).color,
                          backgroundColor: getBondColor(bond).glow,
                          boxShadow: `inset 0 0 8px ${getBondColor(bond).glow}`,
                          border: `1px solid ${getBondColor(bond).color}`,
                        }}
                      >
                        {comp.relationshipName} ({Math.floor(comp.relationship)}/{bondCap})
                      </span>
                      {compatibility !== 'N/A' && (
                        <span className={`text-xs px-2 py-0.5 rounded ${
                          compatibility >= 5 ? 'bg-green-500/20 text-green-500' :
                          compatibility >= 3 ? 'bg-yellow-500/20 text-yellow-500' :
                          'bg-orange-500/20 text-orange-500'
                        }`}>
                          ⚡{compatibility}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="text-xs text-muted-foreground">
                    Likes: {comp.preferences.join(', ')}
                  </div>
                  {bond >= 3 && (
                    <div
                      className="text-xs font-semibold"
                      style={{ color: getBondColor(bond).color, textShadow: `0 0 6px ${getBondColor(bond).glow}` }}
                    >
                      {roleIcon} Bond Tier {bond >= 9 ? "V" : bond >= 7 ? "IV" : bond >= 5 ? "III" : "II"} — passive {role.toLowerCase()} bonus active
                    </div>
                  )}
                  <Progress value={(comp.relationship / bondCap) * 100} className="h-1" />
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Detailed-only sections: Status, Summons, Combat, Events, Deity, Skills, Materials, Monsters */}
      {!simplifiedMode && (
        <>
          {statusEffects.length > 0 && (
            <div className="space-y-2">
              <div className="text-sm font-semibold flex items-center gap-1">
                <Shield className="w-4 h-4" /> Status Effects
              </div>
              <div className="flex flex-wrap gap-1">
                {statusEffects.map((effect, i) => (
                  <span 
                    key={i} 
                    className={`px-2 py-1 rounded text-xs ${
                      effect.type === 'good' 
                        ? 'bg-primary/20 text-primary' 
                        : 'bg-destructive/20 text-destructive'
                    }`}
                    title={effect.description}
                  >
                    {effect.icon} {effect.name} {effect.isPermanent ? '(∞)' : `(${effect.duration ?? '?'})`}
                  </span>
                ))}
              </div>
            </div>
          )}

          {summons.length > 0 && (
            <div className="space-y-2">
              <div className="text-sm font-semibold flex items-center gap-1">
                <Sparkles className="w-4 h-4" /> Summons
              </div>
              <div className="space-y-2">
                {summons.map((summon, i) => (
                  <div key={i} className="bg-gradient-to-r from-primary/20 to-accent/20 p-2 rounded">
                    <div className="font-bold text-sm">{summon.name}</div>
                    <div className="text-xs text-muted-foreground">{summon.description}</div>
                    <div className="text-xs text-accent mt-1">
                      {summon.ability} (Power: {summon.power})
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {married && (
            <div className="bg-primary/10 p-2 rounded">
              <div className="text-xs text-muted-foreground">💍 Married to</div>
              <div className="font-medium text-sm">{married.name}</div>
              {hasOffspring && (
                <div className="text-xs text-primary mt-1">
                  Child: {offspringData.name} ({offspringData.gender})
                </div>
              )}
            </div>
          )}

          <Tabs defaultValue="combat" className="w-full">
            <TabsList className="w-full">
              <TabsTrigger value="combat" className="flex-1 text-xs">⚔️ Combat</TabsTrigger>
              <TabsTrigger value="events" className="flex-1 text-xs">📜 Events</TabsTrigger>
              <TabsTrigger value="map" className="flex-1 text-xs">🗺️ Map</TabsTrigger>
              <TabsTrigger value="bonds" className="flex-1 text-xs">💞 Bonds</TabsTrigger>
            </TabsList>
            <TabsContent value="combat">
              <div className="bg-muted p-2 rounded space-y-1 max-h-48 overflow-y-auto">
                {combatLog.length === 0 ? (
                  <div className="text-xs text-muted-foreground italic">No combat yet...</div>
                ) : (
                  combatLog.slice(0, 20).map((log, i) => (
                    <div key={i} className="text-xs">
                      <div>{log.description}</div>
                      {log.playerHp !== undefined && (
                        <div className="text-muted-foreground ml-2">
                          HP: {log.playerHp}/{log.details?.playerMaxHp} | Enemy: {log.enemyHp}/{log.details?.enemyMaxHp} | DMG: {log.damage}
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </TabsContent>
            <TabsContent value="events">
              <div className="bg-muted p-2 rounded space-y-1 max-h-48 overflow-y-auto">
                {eventLog.length === 0 ? (
                  <div className="text-xs text-muted-foreground italic">No events yet...</div>
                ) : (
                  eventLog.map((event, i) => (
                    <div 
                      key={i} 
                      className={`text-xs ${
                        event.sentiment === 'negative' ? 'text-event-negative' :
                        event.sentiment === 'neutral' ? 'text-event-neutral' :
                        'text-event-positive'
                      }`}
                    >
                      • {event.text}
                    </div>
                  ))
                )}
              </div>
            </TabsContent>
            <TabsContent value="map">
              <AsciiMap
                travelState={travelState}
                currentQuest={currentQuest}
                questProgress={questProgress}
                combatLog={combatLog}
                companionsCount={companions.length}
                isDead={isDead}
                fame={fame}
              />
            </TabsContent>
            <TabsContent value="bonds">
              <RelationshipGraph history={bondHistory} />
            </TabsContent>
          </Tabs>

          <div className="space-y-2">
            <div className="text-sm font-semibold flex items-center gap-1">
              <Crown className="w-4 h-4" /> Deity & Alignment
            </div>
            <div className="bg-muted p-2 rounded space-y-1">
              <div className="text-xs">
                <span className="text-muted-foreground">Worshipping:</span> {deity.name}
              </div>
              <div className="text-xs text-muted-foreground">
                {deity.domain} • {deity.personality}
              </div>
              <div className="text-xs">
                <span className="text-muted-foreground">Deity Alignment:</span> {deity.alignment}
              </div>
              <div className="text-xs">
                <span className="text-muted-foreground">Favor:</span> {deity.favor}/100
              </div>
              <Progress value={deity.favor} className="h-1" />
              <div className="text-xs mt-1">
                <span className="text-muted-foreground">Your Alignment:</span> {alignment}
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-sm font-semibold flex items-center gap-1">
              <Cloud className="w-4 h-4" /> Weather
            </div>
            <div className="bg-muted p-2 rounded">
              <div className="font-medium text-sm">{weather.icon} {weather.name}</div>
              <div className="text-xs text-muted-foreground">{weather.description}</div>
              <div className="text-xs text-primary mt-1">{weather.effect}</div>
            </div>
          </div>

          {lifeSkills.length > 0 && (
            <div className="space-y-2">
              <div className="text-sm font-semibold flex items-center gap-1">
                <TrendingUp className="w-4 h-4" /> Life Skills
              </div>
              <div className="space-y-1">
                {lifeSkills.map((skill, i) => (
                  <div key={i} className="bg-muted p-2 rounded">
                    <div className="flex justify-between text-xs">
                      <span>{skill.name}</span>
                      <span className="text-primary">{skill.rank}</span>
                    </div>
                    <Progress value={(skill.experience % 100)} className="h-1 mt-1" />
                  </div>
                ))}
              </div>
            </div>
          )}

          {materials.length > 0 && (
            <div className="space-y-2">
              <div className="text-sm font-semibold flex items-center gap-1">
                <Hammer className="w-4 h-4" /> Materials
              </div>
              <div className="flex flex-wrap gap-1">
                {materials.map((mat, i) => (
                  <span key={i} className="bg-accent/20 text-accent px-2 py-1 rounded text-xs">
                    {mat.name}: {mat.amount}
                  </span>
                ))}
              </div>
            </div>
          )}

          {championsDefeated > 0 && (
            <div className="space-y-2">
              <div className="text-sm font-semibold flex items-center gap-1">
                👑 Champions Defeated: {championsDefeated}
              </div>
              {getChampionSlayerTitle(championsDefeated) && (
                <div className="text-xs text-accent">Title: {getChampionSlayerTitle(championsDefeated)}</div>
              )}
            </div>
          )}

          {monstersKilled.length > 0 && (
            <div className="space-y-2">
              <div className="text-sm font-semibold flex items-center gap-1">
                <Skull className="w-4 h-4" /> Monster Kills ({monstersKilled.reduce((sum, m) => sum + m.count, 0)} Total)
              </div>
              <div className="space-y-1 max-h-32 overflow-y-auto">
                {monstersKilled
                  .sort((a, b) => b.count - a.count)
                  .slice(0, 10)
                  .map((monster, i) => (
                    <div key={i} className="bg-muted p-1 rounded text-xs flex justify-between">
                      <span>{monster.name}</span>
                      <span className="text-primary">
                        x{monster.count} {monster.rank && `(R${monster.rank})`}
                      </span>
                    </div>
                  ))}
              </div>
            </div>
          )}

          <div className="bg-muted p-2 rounded">
            <div className="text-xs text-muted-foreground">Favorite Shop</div>
            <div className="font-medium text-sm">{shopName}</div>
            <div className="text-xs text-accent mt-1">Treasure: {treasure} gold worth</div>
          </div>

          {activeEffects.length > 0 && (
            <div className="space-y-2">
              <div className="text-sm font-semibold flex items-center gap-1">
                <Sparkles className="w-4 h-4" /> Active Buffs
              </div>
              <div className="flex flex-wrap gap-1">
                {activeEffects.map((effect, i) => (
                  <span 
                    key={i} 
                    className="bg-accent/20 text-accent px-2 py-1 rounded text-xs"
                  >
                    {effect.type.replace('_', ' ').toUpperCase()}
                    {effect.endTime && ` (${Math.ceil((effect.endTime - Date.now()) / 1000 / 60)}m)`}
                  </span>
                ))}
              </div>
            </div>
          )}
        </>
      )}

      <LoveQuestCelebration
        kind={loveCelebration}
        soulmate={companions[0] || null}
        firstChild={children[0]}
        classTitle={getClassDestiny(character.class).title}
        onClose={() => setLoveCelebration(null)}
        onBeginDynasty={handleBeginDynasty}
        onBeginSuccession={handleBeginSuccession}
      />

      <BondInterludeOverlay
        scene={interludeQueue[0] || null}
        onDismiss={() => setInterludeQueue(prev => prev.slice(1))}
      />

      <Shop
        isOpen={isShopOpen}
        onClose={() => setIsShopOpen(false)}
        shopName={shopName}
        playerGold={stats.gold}
        playerLevel={stats.level}
        onPurchase={handleShopPurchase}
        onRefresh={handleShopRefresh}
      />

      {isCodexOpen && (
        <CodexComponent
          codex={codex}
          onClose={() => setIsCodexOpen(false)}
        />
      )}
      </div>
    </Card>
  );
};

export default GameScreen;
