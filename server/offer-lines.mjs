// Splits a cleaned offer into quotable lines and remembers the section of each one,
// so a "Deseable:" heading or a benefits list changes how its lines are read.

const maxHeadingLength = 80

const preferredHeading =
  /^(?:(?:requisitos?|conocimientos?|habilidades|competencias|experiencia)\s+)?(?:deseables?|valorables?|opcionales?|no\s+excluyentes?|nice\s+to\s+have|bonus(?:\s+points)?|preferred(?:\s+qualifications)?|se\s+valorar?[aá]?|(?:ser[aá]|es)\s+un\s+plus|plus)(?:\s*\([^)]*\))?\s*:?$/iu
const benefitsHeading =
  /(?<!\p{L})(?:beneficios?|ofrecemos|te\s+ofrece|benefits|perks|we\s+offer)(?!\p{L})/iu
const knownHeading =
  /^¿?(?:requisitos?|requerimientos|requirements|qualifications|perfil|formaci[oó]n|funciones|responsabilidades|responsibilities|descripci[oó]n|condiciones|(?:lo\s+que|qu[eé])\s+(?:necesitamos|necesitas|buscamos|esperamos|pedimos|har[aá]s)|what\s+(?:we|you))(?!\p{L})/iu

const preferredWords =
  /(?<!\p{L})(?:deseables?|preferidos?|preferibles?|preferred|desirable|plus|nice\s+to\s+have|bonus\s+points|valorables?|se\s+valorar?[aá]?|no\s+(?:(?:es|ser[aá])\s+)?(?:un\s+)?(?:criterio\s+)?excluyentes?|ideal)(?!\p{L})/iu

const negatedNeed =
  /(?<!\p{L})(?:no\s+(?:(?:es|son|ser[aá]n?|se|te|hace|you)\s+)?(?:necesari[oa]s?|necesitas?|indispensables?|obligatori[oa]s?|imprescindibles?|requier\p{L}*|requerid[oa]s?|exig\p{L}*|ped\p{L}*|pid\p{L}*|falta)|sin\s+necesidad\s+de|not\s+(?:required|necessary)|no\s+need)(?!\p{L})/iu

// "S/. 50" and "Ing. de Sistemas" do not end a sentence.
const sentenceEnd =
  /(?<=[.!?])(?<!(?:S\/|\b(?:Ing|Lic|Av|Sr|Sra|Dr|Dra|Nro|aprox))\.)\s+|\s+[•●▪✓✔]\s*/i

function headingSection(text, isBullet) {
  if (isBullet || text.length > maxHeadingLength) return null
  const endsLikeHeading = /[:?]$/.test(text)
  const words = text.split(/\s+/).length
  if (preferredHeading.test(text)) return 'preferred'
  if (!endsLikeHeading && (words > 6 || /[.!;,]$/.test(text))) return null
  if (benefitsHeading.test(text)) return 'benefits'
  if (endsLikeHeading ? text.endsWith(':') || words <= 8 : knownHeading.test(text)) return 'other'
  return null
}

/** Returns `{ text, section, heading }` for each sentence. Headings are kept as lines. */
export function offerLines(value) {
  const lines = []
  let section = 'other'
  let heading = ''
  for (const raw of value.split(/\n+/)) {
    // Collapsing every kind of space keeps the patterns below linear.
    const plain = raw.replace(/\s+/g, ' ').trim()
    const isBullet = /^[-*•●▪·–✓✔] ?\S/.test(plain)
    const line = plain.replace(/^(?:[-*•●▪·–✓✔]\s?)+/, '')
    if (!/[\p{L}\d]/u.test(line)) continue
    const next = headingSection(line, isBullet)
    if (next) {
      section = next
      heading = line
      lines.push({ text: line, section, heading, isHeading: true })
      continue
    }
    for (const sentence of line.split(sentenceEnd)) {
      const text = sentence.trim()
      if (text) lines.push({ text, section, heading, isHeading: false })
    }
  }
  return lines
}

export function isPreferredLine({ text, section }) {
  return section === 'preferred' || preferredWords.test(text)
}

/** The part of a sentence that governs what comes at `index`. */
export function clauseBefore(text, index) {
  return text
    .slice(0, index)
    .split(/[,;:]|(?<!\p{L})(?:pero|aunque|sino|but)(?!\p{L})/iu)
    .at(-1)
}

/** "No es necesario saber Docker" names a skill without asking for it. */
export function isDiscarded(text, index) {
  const before = text.slice(0, index).split(/;|(?<!\p{L})(?:pero|aunque|sino|but)(?!\p{L})/iu)
  return (
    negatedNeed.test(before.at(-1)) || /^\S*\s+(?:is\s+)?not\s+required/i.test(text.slice(index))
  )
}
