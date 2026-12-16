import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ChevronLeft, Star } from "lucide-react";
import { GameMode } from "@/lib/gameMode";
import { DEFAULT_LOVE_QUEST_MINUTES, formatLoveQuestLimit, LOVE_QUEST_TIME_OPTIONS } from "@/lib/loveQuest";

interface DifficultySelectorProps {
  mode: GameMode;
  onSelect: (difficulty: number, mode: GameMode, loveQuestMinutes?: number) => void;
  onBack: () => void;
}

const difficulties = [
  {
    level: 1,
    name: "Basic Quest",
    description: "For casual adventurers. Very low death chance, forgiving gameplay.",
    stars: 1,
    color: "text-green-500"
  },
  {
    level: 2,
    name: "Adventurer Quest",
    description: "Balanced experience. Moderate challenges with reasonable risk.",
    stars: 2,
    color: "text-blue-500"
  },
  {
    level: 3,
    name: "Hero's Quest",
    description: "Challenging gameplay. Death is a real threat for the unprepared.",
    stars: 3,
    color: "text-yellow-500"
  },
  {
    level: 4,
    name: "Legendary Quest",
    description: "Extremely difficult. Only the skilled survive. High risk, high reward.",
    stars: 4,
    color: "text-orange-500"
  },
  {
    level: 5,
    name: "Impossible Quest",
    description: "Brutal difficulty. Death lurks around every corner. For masochists only.",
    stars: 5,
    color: "text-red-500"
  },
  {
    level: 6,
    name: "Cursed Quest",
    description: "Curse of the Randoma. Any face, species, or bond rank may hide a Randoma. Fame draws their attention; genuine love or murderous sabotage may follow. Nothing is certain.",
    stars: 6,
    color: "text-destructive"
  }
];

const modeNames: Record<GameMode, string> = {
  perpetual: "Perpetual",
  campaign: "Campaign",
  lovequest: "LoveQuest",
};

export const DifficultySelector = ({ mode, onSelect, onBack }: DifficultySelectorProps) => {
  const [loveQuestMinutes, setLoveQuestMinutes] = useState<number>(DEFAULT_LOVE_QUEST_MINUTES);

  return (
    <Card className="w-full">
      <CardHeader>
        <div className="mb-2 flex items-center gap-2">
          <Button variant="ghost" size="icon" onClick={onBack} aria-label="Back to mode selection">
            <ChevronLeft className="h-5 w-5" />
          </Button>
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Step 2 of 2 · {modeNames[mode]}
            </p>
            <CardTitle className="text-2xl">Select Difficulty</CardTitle>
          </div>
        </div>
        <CardDescription>
          Choose your challenge level. Higher difficulty means greater danger but better rewards!
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {mode === "lovequest" && (
          <div className="space-y-2 rounded-lg border border-primary/30 bg-primary/5 p-3">
            <div>
              <div className="text-sm font-semibold">Skirmish time limit</div>
              <p className="text-xs text-muted-foreground">The countdown pauses whenever you leave the adventure. Bond 10 stops the clock.</p>
            </div>
            <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="LoveQuest time limit">
              {LOVE_QUEST_TIME_OPTIONS.map((minutes) => (
                <button
                  key={minutes}
                  type="button"
                  role="radio"
                  aria-checked={loveQuestMinutes === minutes}
                  onClick={() => setLoveQuestMinutes(minutes)}
                  className={`rounded border px-2 py-2 text-xs font-medium ${loveQuestMinutes === minutes ? "border-primary bg-primary/15 text-primary" : "border-border"}`}
                >
                  {formatLoveQuestLimit(minutes)}
                </button>
              ))}
            </div>
          </div>
        )}
        {difficulties.map((diff) => (
          <button
            key={diff.level}
            type="button"
            onClick={() => onSelect(diff.level, mode, mode === "lovequest" ? loveQuestMinutes : undefined)}
            className="group w-full rounded-lg border border-border p-4 text-left transition-all hover:border-primary hover:bg-accent/50"
          >
            <div className="mb-2 flex items-start justify-between">
              <div>
                <h3 className="text-lg font-bold transition-colors group-hover:text-primary">
                  {diff.name}
                </h3>
                <div className="mt-1 flex gap-0.5">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <Star
                      key={i}
                      className={`h-4 w-4 ${
                        i < diff.stars
                          ? `${diff.color} fill-current`
                          : "text-muted-foreground"
                      }`}
                    />
                  ))}
                </div>
              </div>
            </div>
            <p className="text-sm text-muted-foreground">{diff.description}</p>
          </button>
        ))}
      </CardContent>
    </Card>
  );
};
