import { Button } from "@/components/ui/button";
import { getHeirProgress, HeirPath, HeirRecord } from "@/lib/heirGoals";

export default function HeirGoalPanel({ gender, path, heirs, onChange }: {
  gender: string; path: HeirPath; heirs: HeirRecord[]; onChange: (path: HeirPath) => void;
}) {
  const progress = getHeirProgress(gender, path, heirs);
  return <section aria-label="Champion legacy" className="rounded-lg border border-border p-3 space-y-2">
    <div className="text-sm font-bold">Champion legacy · {gender}</div>
    <div className="text-xs text-primary">{progress.label}</div>
    {gender === "Nonbinary" && <>
      <p className="text-xs text-muted-foreground">Choose your legacy before your first heir. Any partner gender or species is welcome.</p>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Heir path">
        {([['mothering', 'Mother 50'], ['fathering', 'Father 50'], ['balanced', '25 of each']] as const).map(([value, label]) =>
          <Button key={value} size="sm" variant={path === value ? "default" : "outline"}
            aria-pressed={path === value} disabled={heirs.length > 0} onClick={() => onChange(value)}>{label}</Button>)}
      </div>
    </>}
  </section>;
}