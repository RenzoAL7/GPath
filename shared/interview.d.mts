import type { AnswerKind } from './progress.mjs'

export type InterviewOffer = {
  /** Title of the offer or the job the person wrote. */
  role: string
  fromRole: boolean
  technical: string[]
  general: { kind: string; name: string; text: string }[]
  situations: { id: string; text: string }[]
  salary: string | null
  workMode: string | null
  quotes: Record<string, string | null>
  skills: { name: string; line: string | null; example: boolean }[] | null
  fromCv: boolean
}

export type InterviewQuestion = {
  id: string
  kind: AnswerKind
  /** From 1 to 4, in the order of `levels`. */
  level: number
  question: string
  /** What the server receives instead, when the question mentions the CV. */
  sent?: string
  quote: string | null
  note: string | null
  points: string[]
  tip: string | null
  avoid: string
}

export function interviewRounds(offer: InterviewOffer): InterviewQuestion[][]

export const levels: string[]
