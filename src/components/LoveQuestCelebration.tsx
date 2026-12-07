import { Baby, Crown, Heart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ChildInfo, Companion } from "@/lib/companionGenerator";
import { DYNASTY_HEIR_GOAL } from "@/lib/loveQuest";

interface LoveQuestCelebrationProps {
  kind: "soulmate" | "dynasty" | null;
  soulmate: Companion | null;
  firstChild?: ChildInfo;
  classTitle: string;
  onClose: () => void;
  onBeginDynasty: () => void;
  onBeginSuccession: () => void;
}

const LoveQuestCelebration = ({ kind, soulmate, firstChild, classTitle, onClose, onBeginDynasty, onBeginSuccession }: LoveQuestCelebrationProps) => {
  if (!kind) return null;
  const dynasty = kind === "dynasty";

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center bg-background/95 backdrop-blur-sm p-4">
      <div className="w-full max-w-md rounded-xl border border-primary bg-card p-6 text-center shadow-2xl space-y-4">
        {dynasty ? <Crown className="h-14 w-14 mx-auto text-primary" /> : <Heart className="h-14 w-14 mx-auto text-primary" />}
        <div className="text-xs uppercase tracking-[0.2em] text-muted-foreground">
          {dynasty ? "Love Campaign Complete" : "LoveQuest Victory"}
        </div>
        <h2 className="text-2xl font-bold text-primary">
          {dynasty ? "A Dynasty Begins!" : "Bond 10 — One True Soulmate!"}
        </h2>
        <p className="text-sm leading-relaxed text-muted-foreground">
          {dynasty
            ? `You retire as ${classTitle}, your ${DYNASTY_HEIR_GOAL}-heir dynasty secured. ${firstChild?.name || "Your first child"} is ready to leave home and carve a path through the world.`
            : `${soulmate?.name || "Your fated companion"} is your one true soulmate. Part 2, the Love Campaign, now invites you to build a ${DYNASTY_HEIR_GOAL}-heir dynasty together.`}
        </p>
        {dynasty ? (
          <Button onClick={onBeginSuccession} className="w-full" size="lg">
            <Baby className="h-5 w-5 mr-2" /> Begin as {firstChild?.name || "the first heir"}
          </Button>
        ) : (
          <div className="space-y-2">
            <Button onClick={onBeginDynasty} className="w-full" size="lg">
              <Crown className="h-5 w-5 mr-2" /> Attempt Part 2: Love Campaign
            </Button>
            <Button onClick={onClose} variant="outline" className="w-full">Keep celebrating for now</Button>
          </div>
        )}
      </div>
    </div>
  );
};

export default LoveQuestCelebration;
