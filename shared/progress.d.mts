export type AnswerKind = 'intro' | 'story' | 'case' | 'gap' | 'fact'
export type Comparison = {
  gained: { id: string; label: string; quote: string }[]
  missing: { id: string; label: string }[]
  segments: { text: string; added: boolean }[]
}
export function markAdded(first: string, second: string): Comparison['segments']
export function sameAnswer(first: string, second: string): boolean
export function compareAttempts(kind: AnswerKind, first: string, second: string): Comparison
