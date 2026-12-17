import { Heart, Crown, Clock3, Baby, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { ChildInfo, Companion } from "@/lib/companionGenerator";
import {
  DYNASTY_HEIR_GOAL,
  formatLoveQuestTime,
  getDynastyProgress,
  LoveQuestState,
} from "@/lib/loveQuest";

interface LoveQuestPanelProps {
  state: LoveQuestState;
  soulmate: Companion | null;
  children: ChildInfo[];
  fame: number;
  level: number;
  className: string;
  heirCredit?: number;
  onBeginDynasty: () => void;
  onRetire: () => void;
}

const LoveQuestPanel = ({ state, soulmate, children, fame, level, className, heirCredit = children.length, onBeginDynasty, onRetire }: LoveQuestPanelProps) => {
  const dynasty = getDynastyProgress(className, fame, level, heirCredit);
  const firstChild = children[0];

  return (
    <section aria-label="LoveQuest progress" className="rounded-lg border border-primary/40 bg-primary/5 p-3 space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-1.5 text-sm font-bold text-primary">
            <Heart className="h-4 w-4" /> LoveQuest
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">
            {state.stage === "skirmish" && (soulmate ? `Raise ${soulmate.name} to Bond 10.` : "Your first quest reveals your one fated companion.")}
            {state.stage === "soulmate" && "One true soulmate found. The Love Campaign awaits."}
            {state.stage === "dynasty" && `Build one ${DYNASTY_HEIR_GOAL}-heir dynasty with ${soulmate?.name || state.soulmateName}.`}
            {state.stage === "succession" && `The first heir now carves their own path. Founded by ${state.founderName}.`}
          </p>
        </div>
        {state.stage === "skirmish" && (
          <div className="text-right shrink-0">
            <div className="flex items-center gap-1 text-lg font-mono font-bold text-primary">
              <Clock3 className="h-4 w-4" /> {formatLoveQuestTime(state.remainingMs)}
            </div>
            <div className="text-[10px] text-muted-foreground">pauses away from play</div>
          </div>
        )}
      </div>

      {state.stage === "skirmish" && (
        <>
          <Progress value={(state.remainingMs / state.initialMs) * 100} className="h-1.5" />
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>{soulmate ? `Bond ${Math.floor(soulmate.relationship)}/10 · cap unlocked` : "Only one companion — no replacements"}</span>
            <span className="flex items-center gap-1"><Sparkles className="h-3 w-3" /> {state.overtures} overtures</span>
          </div>
        </>
      )}

      {state.stage === "soulmate" && (
        <Button onClick={onBeginDynasty} className="w-full" size="sm">
          <Crown className="h-4 w-4 mr-1" /> Begin Part 2: Love Campaign
        </Button>
      )}

      {state.stage === "dynasty" && (
        <div className="space-y-2">
          <div className="grid grid-cols-3 gap-1.5 text-center text-xs">
            <div className={`rounded p-2 ${dynasty.heirsReady ? "bg-primary/15 text-primary" : "bg-muted"}`}>
              <Baby className="h-3.5 w-3.5 mx-auto mb-1" />
              <div className="font-bold">{Math.min(heirCredit, DYNASTY_HEIR_GOAL)}/{DYNASTY_HEIR_GOAL}</div>
              <div className="text-[10px] text-muted-foreground">heirs</div>
            </div>
            <div className={`rounded p-2 ${dynasty.fameReady ? "bg-primary/15 text-primary" : "bg-muted"}`}>
              <Crown className="h-3.5 w-3.5 mx-auto mb-1" />
              <div className="font-bold">{fame}/{dynasty.fameRequired}</div>
              <div className="text-[10px] text-muted-foreground">{dynasty.title}</div>
            </div>
            <div className={`rounded p-2 ${dynasty.levelReady ? "bg-primary/15 text-primary" : "bg-muted"}`}>
              <Sparkles className="h-3.5 w-3.5 mx-auto mb-1" />
              <div className="font-bold">Lv {level}/{dynasty.levelRequired}</div>
              <div className="text-[10px] text-muted-foreground">retirement</div>
            </div>
          </div>
          <Progress value={(Math.min(heirCredit, DYNASTY_HEIR_GOAL) / DYNASTY_HEIR_GOAL) * 100} className="h-1.5" />
          <Button onClick={onRetire} disabled={!dynasty.canRetire || !firstChild} className="w-full" size="sm">
            <Crown className="h-4 w-4 mr-1" />
            {dynasty.canRetire ? `Retire & send ${firstChild?.name} into the world` : "Dynasty requirements not yet met"}
          </Button>
        </div>
      )}

      {state.stage === "succession" && (
        <div className="text-xs text-primary">👑 {state.founderTitle} · {DYNASTY_HEIR_GOAL}-heir dynasty secured</div>
      )}
    </section>
  );
};

export default LoveQuestPanel;
