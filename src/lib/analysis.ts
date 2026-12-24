import { decideOffer } from '../../shared/decision.mjs'
import { interviewRounds, type InterviewQuestion } from '../../shared/interview.mjs'
import { linkedinSearchMessage, publicOfferUrl } from '../../shared/linkedin.mjs'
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

/** What the offer asks from the person: degree, term, language or experience. */
export type GeneralRequirement = {
  kind: 'study' | 'cycle' | 'language' | 'experience'
  label: string
  name: string
  preferred: boolean
  text: string
}

export type AnalysisResult = {
  input: { type: 'url' | 'text'; originalUrl?: string }
  offer?: { title: string | null }
  targetRole: { id: TargetRoleId; label: string }
  requirements: {
    technical: string[]
    preferred: string[]
    general: GeneralRequirement[]
    level: string | null
    location: string | null
    workMode: string | null
    salary: string | null
  }
  /** Day-to-day situations the offer mentions, used to practice the interview. */
  situations: { id: string; text: string }[]
  alerts?: { id: string; label: string; text: string }[]
  /** The sentence where the page says it no longer takes applications. */
  closed?: { text: string } | null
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

function isGeneralRequirement(value: GeneralRequirement) {
  return (
    [value?.kind, value?.label, value?.name, value?.text].every(
      (field) => typeof field === 'string',
    ) && typeof value.preferred === 'boolean'
  )
}

export function parseResult(value: unknown): AnalysisResult {
  const result = value as AnalysisResult | null
  // While a deploy finishes, the previous API may still answer without these lists.
  const general = result?.requirements?.general ?? []
  const situations = result?.situations ?? []
  if (
    !result ||
    !['url', 'text'].includes(result.input?.type) ||
    (result.offer !== undefined &&
      (!result.offer || (result.offer.title !== null && typeof result.offer.title !== 'string'))) ||
    typeof result.targetRole?.label !== 'string' ||
    !isStringArray(result.requirements?.technical) ||
    !isStringArray(result.requirements?.preferred) ||
    !Array.isArray(general) ||
    !general.every(isGeneralRequirement) ||
    !Array.isArray(situations) ||
    !situations.every(
      (situation) => typeof situation?.id === 'string' && typeof situation.text === 'string',
    ) ||
    (result.alerts !== undefined &&
      (!Array.isArray(result.alerts) ||
        !result.alerts.every(
          (alert) => typeof alert.label === 'string' && typeof alert.text === 'string',
        ))) ||
    (result.closed && typeof result.closed.text !== 'string') ||
    !Array.isArray(result.evidence) ||
    !result.evidence.every(
      (evidence) => typeof evidence.label === 'string' && typeof evidence.text === 'string',
    ) ||
    !isStringArray(result.limitations)
  ) {
    throw new Error('Recibimos una respuesta inesperada. Vuelve a intentarlo.')
  }
  return { ...result, situations, requirements: { ...result.requirements, general } }
}

export function safeExternalUrl(value: string | undefined) {
  return value && isHttpUrl(value) ? value : null
}

/** Why a link cannot be read, or an empty string when it can. */
export function linkProblem(url: string) {
  if (!isHttpUrl(url)) return 'Usa un enlace HTTPS público válido.'
  return publicOfferUrl(url) ? '' : linkedinSearchMessage
}

export function normalizeOfferUrl(value: string) {
  return publicOfferUrl(value)?.toString() ?? value
}

export function formatList(values: string[]) {
  if (values.length < 2) return values[0] || ''
  const last = values[values.length - 1]
  const and = /^h?i(?![aeou])/i.test(last) ? 'e' : 'y'
  return `${values.slice(0, -1).join(', ')} ${and} ${last}`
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

/** "carrera, ciclo e idioma", each kind once. */
export function generalLabels(general: GeneralRequirement[]) {
  return formatList([...new Set(general.map(({ label }) => label.toLocaleLowerCase('es')))])
}

/** What to leave in plain sight on the CV, because the offer asks for it. */
export function visibleOnCv(general: GeneralRequirement[]) {
  const items = general.flatMap(({ kind, name }) => {
    if (kind === 'study') return ['tu carrera']
    if (kind === 'cycle') return ['tu ciclo']
    if (kind === 'language') return [`tu nivel de ${name.split(' ')[0].toLocaleLowerCase('es')}`]
    return /^\d|^hasta/i.test(name) ? ['tu tiempo de experiencia'] : []
  })
  return items.length
    ? `La oferta también pide un perfil: deja a la vista en tu CV ${formatList([...new Set(items)])}.`
    : null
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
  if (technical.length) return `${opening}, que menciona ${formatList(technical)}.`
  const { general } = result.requirements
  return general.length
    ? `${opening}. No menciona tecnologías, pero sí el perfil que buscan: ${generalLabels(general)}.`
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

/** An offer with scam signals is one to check, not one to prepare for. */
export function canPractice(result: AnalysisResult) {
  return !result.alerts?.length
}

export function interviewFor(result: AnalysisResult, cv: CvProfile | null) {
  const { technical, general, salary, workMode } = result.requirements
  return interviewRounds({
    role: offerTitle(result),
    fromRole: false,
    technical,
    general,
    salary,
    workMode,
    situations: result.situations,
    quotes: Object.fromEntries(technical.map((name) => [name, evidenceFor(name, result.evidence)])),
    skills: cv?.skills ?? null,
    fromCv: cv?.source === 'pdf',
  })
}

/** One question to show before practicing: the case of the job says more than the opening one. */
export function sampleQuestion([first]: InterviewQuestion[][]) {
  return (first.find(({ level }) => level === 3) ?? first[0]).question
}

/** Says what happens with an answer. The model is only named while it is on. */
export function practicePitch(comments: boolean) {
  return comments
    ? 'Una IA lee tu respuesta, te dice qué faltó y te repregunta.'
    : 'Respondes, ves qué faltó y lo intentas otra vez.'
}

/** Whether the text is meant to be a link, so a typo in one is not taken for a job title. */
export function looksLikeLink(value: string) {
  return /^(?:https?:|www\.)|^[^\s/]+\.[a-z]{2,}(?:\/|$)/i.test(value)
}

const maxRoleLength = 80

/** Why a job title cannot be practiced, or an empty string when it can. */
export function roleProblem(value: string) {
  if (value.length > maxRoleLength) return 'Escribe solo el puesto, o pega la descripción completa.'
  return (value.match(/\p{L}/gu)?.length ?? 0) < 3 ? 'Escribe el puesto, por ejemplo: cajero.' : ''
}

/** Nothing is attributed to an offer when the person only wrote a job title. */
export function interviewForRole(role: string) {
  return interviewRounds({
    role,
    fromRole: true,
    technical: [],
    general: [],
    situations: [],
    salary: null,
    workMode: null,
    quotes: {},
    skills: null,
    fromCv: false,
  })
}

export function decisionFor(
  { alerts, closed, requirements }: AnalysisResult,
  cv: CvProfile | null,
) {
  return decideOffer({
    alerts: alerts ?? [],
    closed,
    technical: requirements.technical,
    general: requirements.general,
    skills: cv?.skills.map(({ name }) => name) ?? null,
  })
}

/** An offer kept only in memory while this tab is open. */
export type SavedOffer = { id: number; result: AnalysisResult }

export const maxOffers = 5

/** Offers that are closed, risky or without clear requirements never count as covered. */
export function countsInPath({ result }: SavedOffer) {
  return !result.alerts?.length && !result.closed && result.requirements.technical.length > 0
}
