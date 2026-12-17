export type HeirRole = "mothered" | "fathered";
export type HeirPath = "mothering" | "fathering" | "balanced";
export interface HeirRecord { heroRole?: HeirRole }

export function resolveHeirPath(gender: string, selected: HeirPath = "balanced"): HeirPath {
  return gender === "Female" ? "mothering" : gender === "Male" ? "fathering" : selected;
}

/** Old saves had no role. Credit existing heirs using the champion's chosen path. */
export function getHeirProgress(gender: string, selected: HeirPath, heirs: HeirRecord[]) {
  const path = resolveHeirPath(gender, selected);
  let mothered = heirs.filter(h => h.heroRole === "mothered").length;
  let fathered = heirs.filter(h => h.heroRole === "fathered").length;
  for (const heir of heirs) {
    if (heir.heroRole) continue;
    if (path === "mothering" || (path === "balanced" && mothered <= fathered)) mothered++;
    else fathered++;
  }
  const motherGoal = path === "fathering" ? 0 : path === "balanced" ? 25 : 50;
  const fatherGoal = path === "mothering" ? 0 : path === "balanced" ? 25 : 50;
  const credited = Math.min(mothered, motherGoal) + Math.min(fathered, fatherGoal);
  return { path, mothered, fathered, motherGoal, fatherGoal, credited,
    ready: mothered >= motherGoal && fathered >= fatherGoal,
    label: path === "balanced" ? `Mothered ${mothered}/25 · Fathered ${fathered}/25`
      : path === "mothering" ? `Mothered ${mothered}/50` : `Fathered ${fathered}/50` };
}

export function nextHeirRole(gender: string, selected: HeirPath, heirs: HeirRecord[]): HeirRole {
  const p = getHeirProgress(gender, selected, heirs);
  if (p.path === "mothering") return "mothered";
  if (p.path === "fathering") return "fathered";
  return p.mothered <= p.fathered ? "mothered" : "fathered";
}