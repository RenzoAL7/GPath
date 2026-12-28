import { skillWords } from '../../shared/skills.mjs'
import { evidenceFor, type AnalysisResult } from './analysis'

export type ExcerptLine = {
  text: string
  segments: { text: string; marked: boolean }[]
  /** Everything it asks for is optional and its own words do not say so. */
  optional: boolean
}

type Requirement = { words: string | null; preferred: boolean }

const saysOptional = /deseable|preferi|valora|opcional|plus|ideal|excluyente|preferred|desirable/i

/** Highlights each requirement, or the whole sentence when its exact words are unknown. */
function highlight(text: string, requirements: Requirement[]) {
  const ranges = requirements
    .map(({ words }) => {
      const from = words ? text.indexOf(words) : -1
      return words && from >= 0 ? [from, from + words.length] : [0, text.length]
    })
    .sort(([first], [second]) => first - second)
  const segments: ExcerptLine['segments'] = []
  let at = 0
  for (const [from, to] of ranges) {
    if (to <= at) continue
    if (from > at) segments.push({ text: text.slice(at, from), marked: false })
    segments.push({ text: text.slice(Math.max(from, at), to), marked: true })
    at = to
  }
  if (at < text.length) segments.push({ text: text.slice(at), marked: false })
  return segments
}

/** The sentences of the offer that ask for something, each one only once. */
export function offerExcerpt({ requirements, evidence }: AnalysisResult) {
  const { general, technical, preferred } = requirements
  const sentences = new Map<string, Requirement[]>()
  const unquoted: string[] = []
  const add = (text: string, requirement: Requirement) =>
    sentences.set(text, [...(sentences.get(text) ?? []), requirement])
  for (const { text, match, preferred: optional } of general)
    add(text, { words: match ?? null, preferred: optional })
  for (const name of [...technical, ...preferred]) {
    const text = evidenceFor(name, evidence)
    if (text) add(text, { words: skillWords(name, text), preferred: preferred.includes(name) })
    else unquoted.push(name)
  }
  const lines: ExcerptLine[] = [...sentences].map(([text, asked]) => ({
    text,
    segments: highlight(text, asked),
    optional: asked.every((item) => item.preferred) && !saysOptional.test(text),
  }))
  return { lines, unquoted }
}
