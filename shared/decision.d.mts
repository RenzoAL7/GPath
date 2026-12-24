export type Decision = {
  level: 'first' | 'prepare' | 'later' | 'check' | 'open' | 'closed' | 'stop'
  title: string | null
  detail: string
}

export function decideOffer(offer: {
  alerts: { id: string; label: string }[]
  closed?: { text: string } | null
  technical: string[]
  general: { kind: string; label: string; name: string; preferred: boolean }[]
  skills: string[] | null
}): Decision

export function sortByDecision<T extends { decision: Decision }>(items: readonly T[]): T[]
