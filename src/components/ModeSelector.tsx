import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ChevronLeft, Heart, Infinity, Trophy } from "lucide-react";
import { CAMPAIGN_HEIR_GOAL, GameMode } from "@/lib/gameMode";

interface ModeSelectorProps {
  onSelect: (mode: GameMode) => void;
  onBack: () => void;
}

const modes = [
  {
    id: "perpetual" as const,
    name: "Perpetual",
    text: "Deaths become close calls in the history log. Endless heirs, never ends.",
    icon: Infinity,
  },
  {
    id: "campaign" as const,
    name: "Campaign",
    text: `Death is real and writes a full morgue file. Raise ${CAMPAIGN_HEIR_GOAL} heirs to win.`,
    icon: Trophy,
  },
  {
    id: "lovequest" as const,
    name: "LoveQuest",
    text: "A timed search for one Bond 10 soulmate, then an optional 50-heir Love Campaign.",
    icon: Heart,
  },
];

export const ModeSelector = ({ onSelect, onBack }: ModeSelectorProps) => {
  return (
    <Card className="w-full">
      <CardHeader>
        <div className="mb-2 flex items-center gap-2">
          <Button variant="ghost" size="icon" onClick={onBack} aria-label="Back to save slots">
            <ChevronLeft className="h-5 w-5" />
          </Button>
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Step 1 of 2</p>
            <CardTitle className="text-2xl">Select Mode</CardTitle>
          </div>
        </div>
        <CardDescription>
          Choose how your adventure ends and what you are striving toward. You will select difficulty next.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {modes.map((mode) => {
          const Icon = mode.icon;
          return (
            <button
              key={mode.id}
              type="button"
              onClick={() => onSelect(mode.id)}
              className="group w-full rounded-lg border border-border p-4 text-left transition-all hover:border-primary hover:bg-accent/50"
            >
              <div className="flex items-start gap-3">
                <Icon className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
                <div>
                  <h3 className="text-lg font-bold transition-colors group-hover:text-primary">{mode.name}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{mode.text}</p>
                </div>
              </div>
            </button>
          );
        })}
      </CardContent>
    </Card>
  );
};
