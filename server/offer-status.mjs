import { offerLines } from './offer-lines.mjs'

// Finds out whether the page itself says the offer is closed. It only reports what the
// page states, with its quote; an offer without that notice may still be closed.

const maxNoticeLength = 220
const word = (source) => new RegExp(`(?<!\\p{L})(?:${source})(?!\\p{L})`, 'iu')

const offer =
  '(?:convocatoria|proceso(?:\\s+de\\s+selecci[oó]n)?|oferta(?:\\s+(?:laboral|de\\s+(?:empleo|trabajo)))?|vacante|aviso|empleo|postulaci[oó]n|postulaciones)'
const closedState = '(?:concluid|cerrad|finalizad|culminad|vencid|caducad|expirad)[oa]s?'
const applications = '(?:postulaciones|solicitudes|candidaturas|postulantes|cvs?)'

const closedPhrases = [
  word(
    `${offer}\\s+(?:ya\\s+)?(?:(?:est[aá]n?|fue|ha\\s+sido|se\\s+encuentra)\\s+)?(?:ya\\s+)?${closedState}`,
  ),
  word(`${offer}\\s+(?:ya\\s+)?(?:ha\\s+)?(?:expirado|caducado|vencido|concluido|finalizado)`),
  word('ya\\s+no\\s+(?:se\\s+)?(?:puedes?|pueden|es\\s+posible)\\s+postular'),
  word(`${offer}\\s+ya\\s+no\\s+est[aá]\\s+(?:disponible|activ[oa]|vigente)`),
  word(`ya\\s+no\\s+(?:se\\s+)?(?:recib\\p{L}*|acept\\p{L}*)\\s+(?:m[aá]s\\s+)?${applications}`),
  word('no\\s+longer\\s+(?:accepting\\s+applications|available)'),
  word(
    '(?:job|position|posting|vacancy)\\s+(?:has\\s+(?:expired|closed|been\\s+(?:filled|closed))|is\\s+(?:now\\s+)?closed)',
  ),
]
// "Una vez que la convocatoria esté cerrada" talks about later, not about today.
const notYet = word(
  'una\\s+vez|cuando|hasta\\s+que|si|despu[eé]s\\s+de|antes\\s+de|once|until|when',
)

const months = {
  enero: 1,
  febrero: 2,
  marzo: 3,
  abril: 4,
  mayo: 5,
  junio: 6,
  julio: 7,
  agosto: 8,
  septiembre: 9,
  setiembre: 9,
  octubre: 10,
  noviembre: 11,
  diciembre: 12,
}
const deadline = new RegExp(
  `(?<!\\p{L})(?:postula\\p{L}*|vigencia|vigente|plazo|cierre|inscripci[oó]n\\p{L}*|convocatoria|fecha\\s+l[ií]mite)[^.\\n]{0,60}?(?:hasta\\s+)?(?:el\\s+)?(\\d{1,2})\\s+de\\s+(${Object.keys(months).join('|')})\\s+(?:de\\s+|del\\s+)?(\\d{4})`,
  'giu',
)

function day(year, month, date) {
  return year * 10_000 + month * 100 + date
}

/** Lima is five hours behind UTC all year, and a deadline lasts until the end of its day. */
function today(now) {
  const lima = new Date(now - 5 * 60 * 60 * 1000)
  return day(lima.getUTCFullYear(), lima.getUTCMonth() + 1, lima.getUTCDate())
}

/** Only when every deadline on the page has passed: some pages list several offers. */
function passedDeadline(lines, now) {
  const found = lines.flatMap(({ text }) =>
    [...text.matchAll(deadline)].map(([, date, month, year]) => ({
      text,
      at: day(Number(year), months[month.toLocaleLowerCase('es')], Number(date)),
    })),
  )
  const latest = found.sort((first, second) => second.at - first.at)[0]
  return latest && latest.at < today(now) ? latest.text : null
}

/** Returns `{ text }` with the sentence that says so, or null. */
export function findClosedNotice(cleanedText, now = Date.now()) {
  const lines = offerLines(cleanedText).filter(({ text }) => text.length <= maxNoticeLength)
  const stated = lines.find(({ text }) =>
    closedPhrases.some((pattern) => {
      const match = pattern.exec(text)
      return match && !notYet.test(text.slice(0, match.index))
    }),
  )
  const text = stated?.text ?? passedDeadline(lines, now)
  return text ? { text } : null
}
