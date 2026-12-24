export type PathOffer = { id: number; skills: string[] }
export type PathStep = { skill: string; offers: number[]; completes: number[]; covered: number }
export function planPath(
  offers: readonly PathOffer[],
  ownedSkills: Iterable<string>,
): { total: number; start: number[]; steps: PathStep[] }
