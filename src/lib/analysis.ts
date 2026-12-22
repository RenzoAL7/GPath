import { mentionsSkill } from '../../shared/skills.mjs'
import type { CvProfile } from './cv'

export type TargetRoleId =
  | 'data-analyst'
  | 'data-engineer'
  | 'backend-developer'
  | 'cloud-devops'
  | 'machine-learning'
  | 'other'

export type AnalyzeRequest = {
  targetRole: TargetRoleId
  profile: { level: 'junior'; skills: string[] }
  url?: string
  description?: string
}

export type Evidence = { label: string; text: string }

export type AnalysisResult = {
  input: { type: 'url' | 'text'; originalUrl?: string }
  offer?: { title: string | null }
  targetRole: { id: TargetRoleId; label: string }
  requirements: {
    technical: string[]
    preferred: string[]
    level: string | null
    location: string | null
    workMode: string | null
    salary: string | null
  }
  alerts?: { id: string; label: string; text: string }[]
  evidence: Evidence[]
  limitations: string[]
}

export function isHttpUrl(value: string) {
  try {
    return new URL(value).protocol === 'https:'
  } catch {
    return false
  }
}

export function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string')
}

export function parseResult(value: unknown): AnalysisResult {
  const result = value as AnalysisResult | null
  if (
    !result ||
    !['url', 'text'].includes(result.input?.type) ||
    (result.offer !== undefined &&
      (!result.offer || (result.offer.title !== null && typeof result.offer.title !== 'string'))) ||
    typeof result.targetRole?.label !== 'string' ||
    !isStringArray(result.requirements?.technical) ||
    !isStringArray(result.requirements?.preferred) ||
    (result.alerts !== undefined &&
      (!Array.isArray(result.alerts) ||
        !result.alerts.every(
          (alert) => typeof alert.label === 'string' && typeof alert.text === 'string',
        ))) ||
    !Array.isArray(result.evidence) ||
    !result.evidence.every(
      (evidence) => typeof evidence.label === 'string' && typeof evidence.text === 'string',
    ) ||
    !isStringArray(result.limitations)
  ) {
    throw new Error('Recibimos una respuesta inesperada. Vuelve a intentarlo.')
  }
  return result
}

export function safeExternalUrl(value: string | undefined) {
  return value && isHttpUrl(value) ? value : null
}

export function sourceValidation(url: string, description: string) {
  const hasUrl = Boolean(url.trim())
  const hasDescription = Boolean(description.trim())
  if (hasUrl && hasDescription) return 'Usa solo una fuente: enlace o descripción.'
  if (!hasUrl && !hasDescription)
    return 'Agrega un enlace público o pega la descripción de la oferta.'
  if (hasUrl && !isHttpUrl(url.trim())) return 'Usa un enlace HTTPS público válido.'
  if (hasUrl) {
    const parsed = new URL(url.trim())
    if (
      /(^|\.)linkedin\.com$/i.test(parsed.hostname) &&
      /\/jobs\/search-results(?:\/|$)/i.test(parsed.pathname)
    ) {
      const currentJobId = parsed.searchParams.get('currentJobId')?.trim() || ''
      if (!/^\d+$/.test(currentJobId))
        return 'Ese enlace es una búsqueda de LinkedIn. Abre una oferta individual o pega su descripción.'
    }
  }
  return ''
}

export function normalizeOfferUrl(value: string) {
  const parsed = new URL(value)
  if (
    /(^|\.)linkedin\.com$/i.test(parsed.hostname) &&
    /\/jobs\/search-results(?:\/|$)/i.test(parsed.pathname)
  ) {
    const currentJobId = parsed.searchParams.get('currentJobId')?.trim() || ''
    if (/^\d+$/.test(currentJobId))
      return new URL(`/jobs/view/${currentJobId}`, parsed.origin).toString()
  }
  return value
}

export function formatList(values: string[]) {
  if (values.length < 2) return values[0] || ''
  if (values.length === 2) return `${values[0]} y ${values[1]}`
  return `${values.slice(0, -1).join(', ')} y ${values[values.length - 1]}`
}

export function offerTitle(result: AnalysisResult) {
  return (
    result.offer?.title ||
    (result.input.type === 'url' ? 'Oferta leída desde el enlace' : 'Descripción pegada por ti')
  )
}

export function careerDirection(result: AnalysisResult) {
  const context = `${offerTitle(result)} ${result.targetRole.label}`.toLocaleLowerCase('es-PE')
  if (
    /(?:datos|data)/.test(context) &&
    /(?:inteligencia artificial|machine learning|\bia\b|\bml\b)/.test(context)
  )
    return 'datos e IA'
  if (/(?:datos|data|anal[ií]tica|analytics|business intelligence|\bbi\b)/.test(context))
    return 'datos y analítica'
  if (/(?:backend|desarrollador|desarrollo|developer|software)/.test(context))
    return 'desarrollo de software'
  if (/(?:cloud|devops|infraestructura)/.test(context)) return 'cloud y DevOps'
  if (/(?:inteligencia artificial|machine learning|\bia\b|\bml\b)/.test(context))
    return 'IA y machine learning'
  return null
}

export function isEntryLevel(result: AnalysisResult) {
  return /practicante|internship|junior/i.test(result.requirements.level || '')
}

export function quickRead(result: AnalysisResult) {
  const direction = careerDirection(result)
  const technical = result.requirements.technical.slice(0, 3)
  const opening = direction
    ? isEntryLevel(result)
      ? `Una oportunidad de entrada en ${direction}`
      : `Una oferta orientada a ${direction}`
    : isEntryLevel(result)
      ? 'Una oportunidad de entrada para ganar experiencia aplicada'
      : 'Una oferta para sumar experiencia práctica'
  return technical.length
    ? `${opening}, que menciona ${formatList(technical)}.`
    : `${opening}. El texto disponible no detalla tecnologías suficientes para valorar el trabajo técnico.`
}

export function offerValue(result: AnalysisResult) {
  const technical = result.requirements.technical.length
  const preferred = result.requirements.preferred.length
  if (preferred)
    return `Separa ${preferred === 1 ? 'una habilidad deseable' : `${preferred} habilidades deseables`} de lo esencial, así sabes qué priorizar.`
  if (technical > 1)
    return `Combina ${technical} herramientas en un mismo puesto. Pregunta cómo se usan juntas en el trabajo diario.`
  if (technical === 1) return 'Se centra en una herramienta concreta que podrás explorar a fondo.'
  return 'El texto permite ubicar el puesto, aunque faltan detalles para valorar qué experiencia ofrece.'
}

export function evidenceFor(name: string, evidence: Evidence[]) {
  return evidence.find((item) => mentionsSkill(name, item.text))?.text ?? null
}

export function cvSkill(name: string, cv: CvProfile | null) {
  return cv?.skills.find((skill) => skill.name === name) ?? null
}

export function genericDemonstration(result: AnalysisResult) {
  const technical = result.requirements.technical.slice(0, 2)
  return technical.length
    ? `Si ya trabajaste con ${formatList(technical)}, destácalo en tu postulación y ten en mente alguna tarea o proyecto por si te preguntan.`
    : 'Destaca la experiencia que más se relacione con el puesto y pregunta qué tareas asumirías al empezar.'
}

export function personalDemonstration(result: AnalysisResult, cv: CvProfile) {
  const { technical } = result.requirements
  const owned = technical.map((name) => cvSkill(name, cv)).filter((skill) => skill !== null)
  const names = owned.slice(0, 3).map((skill) => skill.name)
  if (!owned.length)
    return 'Tu CV no menciona lo que piden. Destaca la experiencia más cercana que tengas y qué te interesa aprender.'
  if (cv.source === 'manual')
    return `Ya indicaste ${formatList(names.slice(0, 2))}. Si te preguntan, ten en mente alguna tarea o proyecto donde hayas trabajado con eso.`
  const coverage = (line: string) => technical.filter((name) => mentionsSkill(name, line))
  const best = owned
    .flatMap((skill) => (skill.example && skill.line ? [skill.line] : []))
    .sort((first, second) => coverage(second).length - coverage(first).length)[0]
  return best
    ? `Tu mejor ejemplo es «${best}». Conecta con ${formatList(coverage(best))}, así que puedes usarlo si te preguntan por tu experiencia.`
    : `Tu CV ya menciona ${formatList(names)}. Si te preguntan, ten en mente alguna tarea o proyecto donde hayas trabajado con eso.`
}

/** An offer kept only in memory while this tab is open. */
export type SavedOffer = { id: number; result: AnalysisResult }

export const maxOffers = 5

/** Offers with scam signals or without clear requirements never count as covered. */
export function countsInPath({ result }: SavedOffer) {
  return !result.alerts?.length && result.requirements.technical.length > 0
}
