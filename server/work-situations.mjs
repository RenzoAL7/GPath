import { isDiscarded } from './offer-lines.mjs'

// Day-to-day situations an offer mentions, such as dealing with customers or working
// under pressure. The interview practice turns each one into a question, with its quote.

const maxSituations = 6
const start = '(?<!\\p{L})'
const end = '(?!\\p{L})'
// What the company says about itself is not part of the job.
const aboutCompany =
  /(?<!\p{L})(?:promovemos|ofrecemos|fomentamos|celebra(?:mos|ciones)|we\s+(?:offer|invest|provide|celebrate))(?!\p{L})/iu
const phrase = (source) => new RegExp(`${start}(?:${source})${end}`, 'iu')

const situations = [
  [
    'customers',
    phrase(
      'atenci[oó]n\\s+(?:al|a)\\s+(?:cliente|clientes|p[uú]blico|usuarios?)|servicio\\s+al\\s+cliente|(?:atender|atiende|atender[aá]s)\\s+(?:a\\s+)?(?:los\\s+)?(?:clientes|usuarios|reclamos|consultas)|(?:resolver|gestionar)\\s+(?:consultas|reclamos)|customer\\s+(?:service|support)',
    ),
  ],
  [
    'sales',
    phrase(
      '(?:cumplir|cumplimiento|alcanzar|lograr)\\s+(?:con\\s+|de\\s+)?(?:las\\s+|los\\s+)?(?:metas|cuotas)|prospecci[oó]n|cerrar\\s+(?:las\\s+)?ventas|cierre\\s+de\\s+ventas|cartera\\s+de\\s+clientes|sales\\s+(?:targets|quota)',
    ),
  ],
  [
    'pressure',
    phrase(
      '(?:bajo|a\\s+la|la)\\s+presi[oó]n|under\\s+pressure|(?:cumplir|cumplimiento)\\s+(?:con\\s+|de\\s+)?(?:los\\s+|las\\s+)?(?:plazos|fechas|deadlines)|tight\\s+deadlines|multitarea|(?:manejar|manejo\\s+de|coordinar|coordinar[aá]s|gestionar|definir)\\s+(?:las\\s+)?prioridades|fast[-\\s]paced',
    ),
  ],
  [
    'detail',
    phrase(
      'atenci[oó]n\\s+al\\s+detalle|detallistas?|minucios[oa]s?|orden\\s+y\\s+(?:precisi[oó]n|detalle|responsabilidad)|attention\\s+to\\s+detail|detail[-\\s]oriented',
    ),
  ],
  [
    'leadership',
    phrase(
      'liderazgo|(?:liderar|liderar[aá]s|dirigir|dirigir[aá]s|supervisar|supervisar[aá]s)\\s+(?:a\\s+)?(?:un\\s+|el\\s+|al\\s+|los\\s+)?(?:equipos?|personal|grupos?)|leadership\\s+(?:skills|experience)|lead\\s+(?:a\\s+|the\\s+)?teams?',
    ),
  ],
  [
    'communication',
    phrase(
      'comunicaci[oó]n\\s+(?:efectiva|asertiva|fluida|clara|oral|verbal|escrita)|(?:buenas?|excelentes?|s[oó]lidas?)\\s+(?:habilidades\\s+(?:de\\s+)?)?comunicaci[oó]n|habilidades\\s+(?:de\\s+comunicaci[oó]n|comunicativas|comunicacionales)|(?:presentar|presentar[aá]s|exponer|explicar)\\s+(?:los\\s+)?(?:resultados|hallazgos|avances|informes|reportes)|communication\\s+skills',
    ),
  ],
  [
    'teamwork',
    phrase(
      'trabaj(?:o|ar)\\s+(?:en|con)\\s+(?:equipos?|varias\\s+[aá]reas|otras\\s+[aá]reas)|trabajo\\s+colaborativo|equipos?\\s+multidisciplinari[oa]s?|teamwork|team\\s+player|cross[-\\s]functional\\s+teams?',
    ),
  ],
  [
    'problems',
    phrase(
      '(?:resoluci[oó]n|soluci[oó]n)\\s+de\\s+(?:problemas|conflictos)|(?:resolver|solucionar)\\s+problemas|(?:capacidad|pensamiento|perfil)\\s+(?:anal[ií]tic[oa]|cr[ií]tico)|capacidad\\s+de\\s+an[aá]lisis|problem[-\\s]solving|analytical\\s+(?:skills|thinking)',
    ),
  ],
  [
    'initiative',
    phrase(
      'proactiv(?:o|a|os|as|idad)|iniciativa|(?:proponer|propondr[aá]s)\\s+mejoras|mejora\\s+continua|proactive|self[-\\s]starter',
    ),
  ],
  [
    'learning',
    phrase(
      '(?:ganas|deseos?|inter[eé]s|capacidad)\\s+(?:de|por|en)\\s+(?:seguir\\s+)?aprend(?:er|izaje)|aprendizaje\\s+(?:r[aá]pido|continuo|aut[oó]nomo)|autodidactas?|(?:eager|willing(?:ness)?|desire)\\s+to\\s+learn|fast\\s+learner',
    ),
  ],
]

/** Returns `{ id, text }`, one per situation, in the order the offer names them. */
export function findWorkSituations(lines) {
  const found = new Map()
  for (const { text, section, isHeading } of lines) {
    if (isHeading || section === 'benefits' || aboutCompany.test(text)) continue
    for (const [id, pattern] of situations) {
      if (found.has(id)) continue
      const match = pattern.exec(text)
      if (match && !isDiscarded(text, match.index)) found.set(id, text)
    }
  }
  return [...found].slice(0, maxSituations).map(([id, text]) => ({ id, text }))
}
