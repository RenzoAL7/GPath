import { isDiscarded, isPreferredLine } from './offer-lines.mjs'

// Requirements about the person rather than their tools: degree, term, language and
// years of experience. Every value comes from the line that is quoted with it.

const maxLineLength = 2_000
const maxRows = { study: 4, cycle: 3, language: 3, experience: 2 }
const labels = {
  study: 'Carrera',
  degree: 'Estudios',
  cycle: 'Ciclo',
  language: 'Idioma',
  experience: 'Experiencia',
}

const start = '(?<!\\p{L})'
const end = '(?!\\p{L})'

/* ---------- Degrees ---------- */

const engineering =
  'Ingenier[ií]as?(?:\\s+(?:(?:de|en)\\s+)?(?:la\\s+)?(?:Sistemas(?:\\s+(?:Computacionales|de\\s+Informaci[oó]n|e\\s+Inform[aá]tica))?|Industrial(?:\\s+y\\s+(?:de\\s+Sistemas|Comercial))?|Inform[aá]tica(?:\\s+y\\s+de\\s+Sistemas)?|Empresarial(?:\\s+y\\s+de\\s+Sistemas)?|Software|Computaci[oó]n(?:\\s+e\\s+Inform[aá]tica)?|Electr[oó]nica|El[eé]ctrica|Mec[aá]nica(?:\\s+El[eé]ctrica)?|Mecatr[oó]nica|Civil(?:\\s+(?:Industrial|Inform[aá]tica))?|Ambiental|Qu[ií]mica|Minas|Telecomunicaciones|Comercial|Estad[ií]stica|Econ[oó]mica|Financiera|Alimentaria|Alimentos|Geol[oó]gica|Metal[uú]rgica|Biom[eé]dica|Agr[oó]noma|Agroindustrial|Agr[ií]cola|Pesquera|Textil|Datos|Informaci[oó]n|Seguridad(?:\\s+Industrial)?))?'

const careers = [
  engineering,
  'Administraci[oó]n(?:\\s+(?:de|y|en)\\s+(?:Empresas|Negocios(?:\\s+(?:Digitales|Internacionales))?|Marketing|Finanzas|Gesti[oó]n(?:\\s+Comercial)?|Recursos\\s+Humanos|Turismo|Hoteler[ií]a))?',
  'Ciencias?\\s+de\\s+(?:la\\s+)?(?:Computaci[oó]n|Datos|Comunicaci[oó]n)',
  'Ciencias\\s+(?:Contables|Econ[oó]micas|Administrativas|Pol[ií]ticas)',
  'Contabilidad(?:\\s+y\\s+Finanzas)?|Finanzas|Econom[ií]a(?:\\s+y\\s+(?:Finanzas|Negocios\\s+Internacionales))?',
  'Negocios\\s+Internacionales|Comercio\\s+Exterior|Gesti[oó]n\\s+(?:Empresarial|Comercial|P[uú]blica|de\\s+Recursos\\s+Humanos)|Recursos\\s+Humanos|Relaciones\\s+(?:Industriales|P[uú]blicas|Internacionales|Laborales)',
  'Marketing(?:\\s+(?:Digital|y\\s+Publicidad))?|Publicidad|Periodismo|Comunicaci[oó]n(?:es)?(?:\\s+(?:Social|Corporativa|Audiovisual|para\\s+el\\s+Desarrollo|y\\s+(?:Publicidad|Marketing|Periodismo)))?',
  'Dise[nñ]o(?:\\s+(?:Gr[aá]fico|Industrial|de\\s+Interiores|de\\s+Modas|UX(?:\\/UI)?|Digital|Web))?',
  'Psicolog[ií]a(?:\\s+(?:Organizacional|Social))?|Sociolog[ií]a|Antropolog[ií]a|Trabajo\\s+Social|Derecho|Educaci[oó]n(?:\\s+(?:Inicial|Primaria|Secundaria|F[ií]sica))?|Arquitectura',
  'Estad[ií]stica|Matem[aá]ticas?|F[ií]sica|Qu[ií]mica|Biolog[ií]a|Investigaci[oó]n\\s+Operativa|Actuar[ií]a',
  'Enfermer[ií]a|Medicina(?:\\s+(?:Humana|Veterinaria))?|Farmacia(?:\\s+y\\s+Bioqu[ií]mica)?|Nutrici[oó]n|Obstetricia|Odontolog[ií]a|Terapia\\s+F[ií]sica|Veterinaria',
  'Turismo(?:\\s+y\\s+Hoteler[ií]a)?|Hoteler[ií]a|Gastronom[ií]a|Log[ií]stica|Agronom[ií]a|Topograf[ií]a',
  'Sistemas(?:\\s+de\\s+Informaci[oó]n)?|Computaci[oó]n(?:\\s+e\\s+Inform[aá]tica)?|Inform[aá]tica|Software|Electr[oó]nica|Electricidad|Mec[aá]nica|Mecatr[oó]nica|Telecomunicaciones',
  'Computer\\s+Science|(?:Software|Industrial|Computer|Systems|Civil|Electrical|Mechanical)\\s+Engineering|Engineering|Data\\s+Science|Information\\s+(?:Systems|Technology)|Business(?:\\s+Administration)?|Economics|Finance|Accounting|Statistics|Mathematics',
].join('|')

const careerAt = new RegExp(`${start}(?:${careers})${end}`, 'iu')
const nextCareer = new RegExp(
  `^(?:\\s*[,;/·()-]\\s*|\\s+(?:y\\/o|y|e|o|u|and|or)\\s+|\\s*\\n\\s*){1,3}(?:(?:carreras?|de|en|la|las)\\s+)*(${careers})${end}`,
  'iu',
)
// "Ingeniería de Sistemas, Industrial o Civil" names the word only once.
const nextBranch =
  /^(?:\s*[,;/]\s*|\s+(?:y\/o|y|e|o|u)\s+){1,2}(?:de\s+)?(Industrial|Civil|Comercial|Empresarial|Ambiental|El[eé]ctrica|Minas)(?!\p{L})/iu
// "Informática, Ciberseguridad o carrera afín" goes on after the degrees we know.
const relatedFields =
  /^\s*(?:[,;/)]|(?:y\/o|y|o|u|e|or|and|a)\s)[^.]{0,90}?(?<!\p{L})(?:af[ií]n(?:es)?|similar(?:es)?|relacionad[oa]s|related\s+fields?)(?!\p{L})/iu

const studyWord = new RegExp(
  `${start}(?:estudiantes?|estudias|cursando|egresad[oa]s?|bachiller(?:es|ato)?|titulad[oa]s?|t[ií]tulo|licenciad[oa]s?|formaci[oó]n|carreras?|estudios|maestr[ií]a|t[eé]cnic[oa]s?(?=\\s+en\\s)|degree|bachelor|master)${end}`,
  'giu',
)
const notStudies =
  /(?:l[ií]nea|ruta|plan|desarrollo|crecimiento)\s+(?:de\s+)?carrera|soporte\s+t[eé]cnic|(?<!\p{L})a\s+estudios\s+de(?!\p{L})/iu
// Words that may stand between "estudiante" and the first degree. Anything else,
// such as "con experiencia en", means the degree name is really a work area.
const gapWord =
  /^(?:\d{1,2}\p{L}{0,3}|[º°ª]|de|del|la|las|los|el|en|con|a|al|o|os|as|y|u|e|s|in|of|an|the|or|desde|partir|entre|como|m[ií]nimo|menos|ser|estar|actualmente|preferencia|preferentemente|carreras?|estudiantes?|egresad[oa]s?|bachiller(?:es)?|titulad[oa]s?|licenciad[oa]s?|t[ií]tulo|universitari[oa]s?|universidad|t[eé]cnic[oa]s?|institutos?|superior(?:es)?|profesional(?:es)?|acad[eé]mic[oa]s?|complet[oa]s?|incomplet[oa]s?|trunc[oa]s?|concluid[oa]s?|cursando|curso|ciclos?|[uú]ltimos?|a[nñ]os?|sexto|s[eé]ptimo|octavo|noveno|d[eé]cimo|pregrado|estudios|formaci[oó]n|degree|bachelor|master|field)$/iu
const maxGap = 90

function isDegreeGap(gap) {
  return (
    gap.length <= maxGap &&
    gap
      .split(/[\s,:;()/.'’-]+/)
      .filter(Boolean)
      .every((word) => gapWord.test(word.replace(/[º°ª]$/, '') || word))
  )
}

function sameCareer(value) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/^ciencias /, 'ciencia ')
    .replace(/\s+/g, ' ')
}

/** Reads a run of degrees separated only by commas or conjunctions. */
function careerList(text) {
  const first = careerAt.exec(text)
  if (!first) return null
  const names = [first[0]]
  let rest = text.slice(first.index + first[0].length)
  for (;;) {
    const branch = names.some((name) => /^ingenier/i.test(name)) && nextBranch.exec(rest)
    const match = branch || nextCareer.exec(rest)
    if (!match) break
    names.push(
      branch ? `Ingeniería ${/^minas$/i.test(match[1]) ? 'de ' : ''}${match[1]}` : match[1],
    )
    rest = rest.slice(match[0].length)
  }
  const unique = names.filter(
    (name, index) => names.findIndex((other) => sameCareer(other) === sameCareer(name)) === index,
  )
  const related = relatedFields.exec(rest)
  return {
    index: first.index,
    end: text.length - rest.length + (related?.[0].length ?? 0),
    names: unique,
    related: Boolean(related),
  }
}

function studyInLine(text) {
  if (notStudies.test(text)) return null
  for (const word of text.matchAll(studyWord)) {
    const from = word.index + word[0].length
    const list = careerList(text.slice(from))
    if (list && isDegreeGap(text.slice(from, from + list.index)))
      return { ...list, index: from + list.index, end: from + list.end }
  }
  // "Diseño Gráfico, Comunicación y afines" needs no other cue when it opens the line.
  const list = careerList(text)
  return list?.related && list.index === 0 ? list : null
}

const capitalize = (value) => value.charAt(0).toLocaleUpperCase('es') + value.slice(1)

function joinWithOr(values) {
  if (values.length < 2) return values[0] ?? ''
  const last = values.at(-1)
  const glue = /^(?:h?o|8|11)/i.test(last) ? 'u' : 'o'
  return `${values.slice(0, -1).join(', ')} ${glue} ${last}`
}

function careerName({ names, related }) {
  const shown = names.map((name) => capitalize(name.replace(/\s+/g, ' ')))
  if (shown.length > 4) return `${shown.slice(0, 3).join(', ')} y ${shown.length - 3} más`
  return joinWithOr(related ? [...shown, 'afines'] : shown)
}

function findStudies(lines) {
  const found = []
  for (let index = 0; index < lines.length; index++) {
    const line = lines[index]
    if (line.section === 'benefits') continue
    // "Carrera(s):" followed by one degree per line.
    if (line.isHeading && /^(?:carrera|formaci[oó]n|profesi[oó]n)[^?]*:$/iu.test(line.text)) {
      const block = []
      while (lines[index + 1] && !lines[index + 1].isHeading) {
        const { text } = lines[index + 1]
        if (text.split(/\s+/).length > 9 || careerAt.exec(text)?.index !== 0) break
        block.push(text.replace(/[.;,]$/, ''))
        index++
      }
      if (block.length)
        found.push({
          line,
          names: block,
          related: false,
          text: `${line.text} ${block.join(', ')}`,
          match: block.join(', '),
        })
      continue
    }
    const study = studyInLine(line.text)
    if (study && !isDiscarded(line.text, study.index))
      found.push({
        ...study,
        line,
        text: line.text,
        match: line.text.slice(study.index, study.end),
      })
  }

  const keys = found.map(({ names }) => new Set(names.map(sameCareer)))
  const contains = (big, small) => [...small].every((key) => big.has(key))
  const inside = keys.map((big, index) =>
    keys.flatMap((small, other) =>
      other !== index && small.size < big.size && contains(big, small) ? [other] : [],
    ),
  )
  // A list that covers several others is the page summary: the specific ones say more.
  const summaries = new Set(inside.flatMap((others, index) => (others.length > 1 ? [index] : [])))
  return found.filter((_, index) => {
    if (summaries.has(index)) return false
    return !keys.some(
      (other, position) =>
        position !== index &&
        !summaries.has(position) &&
        contains(other, keys[index]) &&
        (other.size > keys[index].size || position < index),
    )
  })
}

const degreePatterns = [
  [/(?<!\p{L})secundaria\s+completa(?!\p{L})/iu, 'Secundaria completa'],
  [
    /(?<!\p{L})(?:estudios|formaci[oó]n|carrera)\s+(?:t[eé]cnic[oa]s?|universitari[oa]s?|superior(?:es)?)(?:\s*(?:\/|o|y|y\/o)\s*(?:t[eé]cnic[oa]s?|universitari[oa]s?))?(?:\s+(?:complet[oa]s?|concluid[oa]s?|trunc[oa]s?|en\s+curso))?(?!\p{L})/iu,
  ],
  [
    /(?<!\p{L})(?:t[ií]tulo\s+(?:universitario|profesional|t[eé]cnico)|bachiller\s+universitario)(?!\p{L})/iu,
  ],
  [
    /(?<!\p{L})(?:bachelor|master|university|college)(?:['’]?s)?\s+degree(?!\p{L})/iu,
    'Título universitario',
  ],
]

function findDegree(lines) {
  for (const line of lines) {
    if (line.section === 'benefits') continue
    for (const [pattern, name] of degreePatterns) {
      const match = pattern.exec(line.text)
      if (match && !isDiscarded(line.text, match.index))
        return [
          {
            line,
            name: name ?? capitalize(match[0].toLowerCase()),
            text: line.text,
            match: match[0],
          },
        ]
    }
  }
  return []
}

/* ---------- Term ---------- */

const ordinalWords = {
  tercer: 3,
  cuarto: 4,
  quinto: 5,
  sexto: 6,
  septimo: 7,
  octavo: 8,
  noveno: 9,
  decimo: 10,
}
const romanNumbers = { iv: 4, v: 5, vi: 6, vii: 7, viii: 8, ix: 9, x: 10 }
const ordinal =
  '(?:\\d{1,2}\\s*(?:\\.?[º°ª]|\\.?(?:er|ro|do|to|mo|vo|no|ero|avo))|tercer|cuarto|quinto|sexto|s[eé]ptimo|octavo|noveno|d[eé]cimo|IV|VIII|VII|VI|IX|V|X|\\d{1,2})'
const glue = '(?:\\s*(?:,|/|-|–|y|u|o|e|a|al|y\\/o)\\s*(?:el\\s+)?)'
// Bounded on purpose: this text comes from outside.
const ordinals = `${ordinal}(?:${glue}{1,2}${ordinal}){0,5}`
const cycleBefore = new RegExp(`${start}(${ordinals})\\s+ciclos?${end}`, 'iu')
const cycleAfter = new RegExp(`${start}ciclos?\\s*:?\\s+(${ordinals})${end}`, 'iu')
const lastCycles = /(?<!\p{L})[uú]ltimos?\s+(?:\p{L}+\s+)?ciclos?(?!\p{L})/iu
const studentLine =
  /estudi|universi|carrera|cursando|formaci|practicant|pre-?profesional|ciclos?\s+\d/iu

function cycleNumber(value) {
  const key = value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
  return ordinalWords[key] ?? romanNumbers[key] ?? Number.parseInt(key, 10)
}

function findCycles(lines) {
  const found = []
  for (const line of lines) {
    if (line.section === 'benefits' || /^\W*si\s+eres\s/iu.test(line.text)) continue
    const { text } = line
    const match = cycleBefore.exec(text) ?? cycleAfter.exec(text)
    if (!match) {
      const last = lastCycles.exec(text)
      if (last && studentLine.test(text))
        found.push({ line, name: 'Últimos ciclos', text, match: last[0] })
      continue
    }
    const numbers = [...match[1].matchAll(new RegExp(ordinal, 'giu'))].map(([value]) =>
      cycleNumber(value),
    )
    const hasOrdinal = /\d\s*(?:\.?[º°ª]|[a-z])|\p{L}{2}/iu.test(match[1])
    if (numbers.some((value) => !(value >= 1 && value <= 14))) continue
    if (!hasOrdinal && !studentLine.test(text)) continue
    const before = text.slice(Math.max(0, match.index - 24), match.index)
    const names = numbers.map((value) => `${value}.º`)
    const isRange =
      names.length === 2 && (/entre\s+(?:el\s+)?$/iu.test(before) || /\sal?\s|-|–/iu.test(match[1]))
    const name = isRange
      ? `Entre ${names[0]} y ${names[1]} ciclo`
      : names.length === 1 && /(?:desde|a\s+partir\s+de)l?\s*(?:el\s+)?$/iu.test(before)
        ? `Desde ${names[0]} ciclo`
        : `${joinWithOr(names)} ciclo`
    const opening = /(?:desde|a\s+partir\s+de|entre)l?\s*(?:el\s+)?$/iu.exec(before)?.[0] ?? ''
    found.push({
      line,
      name,
      text,
      match: opening + match[0],
      preferred: /de\s+preferencia|preferentemente/iu.test(text.slice(0, match.index)),
    })
  }
  return found
}

/* ---------- Languages ---------- */

const languages = [
  ['Inglés', /(?<!\p{L})(?:ingl[eé]s|english)(?!\p{L})/iu],
  ['Portugués', /(?<!\p{L})(?:portugu[eé]s|portuguese)(?!\p{L})/iu],
  ['Francés', /(?<!\p{L})(?:franc[eé]s|french)(?!\p{L})/iu],
  ['Alemán', /(?<!\p{L})(?:alem[aá]n|german)(?!\p{L})/iu],
  ['Italiano', /(?<!\p{L})(?:italiano|italian)(?!\p{L})/iu],
  ['Chino mandarín', /(?<!\p{L})(?:chino|mandar[ií]n|chinese)(?!\p{L})/iu],
  ['Quechua', /(?<!\p{L})quechua(?!\p{L})/iu],
]
const languageLevels = {
  basic: 'básico',
  intermediate: 'intermedio',
  advanced: 'avanzado',
  fluent: 'fluido',
  native: 'nativo',
  professional: 'profesional',
}
const level =
  '(?:b[aá]sico|intermedio(?:\\s+(?:alto|bajo))?|avanzado|fluido|nativo|conversacional|t[eé]cnico|biling[uü]e|basic|(?:upper[- ])?intermediate|advanced|fluent|native|professional|[ABC][12]\\+?)'
const levelRange = new RegExp(
  `${start}(${level})(\\s*(?:/|-|–|a|o|y|to|or)\\s*(${level}))?${end}`,
  'iu',
)
const languageUse =
  /(?:dominio|manejo|conocimientos?|nivel|idiomas?|hablar|habla|proficien\p{L}*|knowledge|command|skills|speak\p{L}*)/iu
const notAsked =
  /(?<!\p{L})(?:cv|curr[ií]culum|resume|clases?|cursos?|profesor\p{L}*|docente|teacher|p[uú]blico|mercado|clientes)(?!\p{L})/iu

const translateLevel = (value) => languageLevels[value.toLowerCase()] ?? value.toLowerCase()
const readableLevel = (value) =>
  /^[abc][12]/i.test(value) ? value.toUpperCase() : translateLevel(value)

function findLanguages(lines) {
  const found = []
  for (const line of lines) {
    if (line.section === 'benefits') continue
    const { text } = line
    for (const [language, pattern] of languages) {
      const match = pattern.exec(text)
      if (!match || isDiscarded(text, match.index)) continue
      const from = match.index + match[0].length
      const after = levelRange.exec(text.slice(from, from + 45))
      const before = levelRange.exec(text.slice(Math.max(0, match.index - 28), match.index))
      const stated = after ?? before
      const isAlone =
        text
          .replace(/[^\p{L}\s]/gu, '')
          .trim()
          .split(/\s+/).length <= 3
      if (!stated && (notAsked.test(text) || !(languageUse.test(text) || isAlone))) continue
      if (stated && notAsked.test(text.slice(Math.max(0, match.index - 25), match.index))) continue
      const range = stated
        ? ` ${readableLevel(stated[1])}${stated[3] ? ` ${/\sa\s|\sto\s|-|–/i.test(stated[2]) ? 'a' : 'o'} ${readableLevel(stated[3])}` : ''}`
        : ''
      found.push({
        line,
        key: language,
        name: `${language}${range}`,
        detailed: Boolean(range),
        text,
        match: after
          ? text.slice(match.index, from + after.index + after[0].length)
          : before
            ? text.slice(Math.max(0, match.index - 28) + before.index, from)
            : match[0],
      })
    }
  }
  // One row per language, with the line that states the level when there is one.
  return languages.flatMap(([language]) => {
    const rows = found.filter(({ key }) => key === language)
    return rows.length ? [rows.find(({ detailed }) => detailed) ?? rows[0]] : []
  })
}

/* ---------- Experience ---------- */

const numberWords = {
  un: 1,
  uno: 1,
  una: 1,
  one: 1,
  dos: 2,
  two: 2,
  tres: 3,
  three: 3,
  cuatro: 4,
  four: 4,
  cinco: 5,
  five: 5,
  seis: 6,
  six: 6,
  siete: 7,
  ocho: 8,
  diez: 10,
  ten: 10,
}
const count = `(?:${Object.keys(numberWords).join('|')}|\\d{1,2})(?:\\s*\\(\\s*\\d{1,2}\\s*\\))?`
const duration = new RegExp(
  `(?<![\\p{L}\\d.,/])(${count})\\s*(\\+)?(?:\\s*(?:-|–|a|o|y|to)\\s*(${count}))?\\s*(\\+)?\\s*(a[nñ]os?|years?|yrs|meses|mes|months?)${end}`,
  'giu',
)
const experienceWord = /(?<!\p{L})(?:experiencias?|experience)(?!\p{L})/iu
const noExperience =
  /(?<!\p{L})(?:sin\s+experiencia|(?:no\s+(?:se\s+|es\s+)?(?:requier\p{L}*|necesit\p{L}*|necesari[oa]|exig\p{L}*|pedimos|piden?|indispensable)\s+(?:contar\s+con\s+|tener\s+)?experiencia)|no\s+experience)(?!\p{L})/iu
const aboutCompany =
  /(?<!\p{L})(?:somos|hemos|contamos\s+con|nuestr[oa]s?\s+(?:empresa|compa[nñ][ií]a|trayectoria|experiencia)|(?:empresa|compa[nñ][ií]a|consultora|grupo)\s+(?:\p{L}+\s+)?con|we\s+(?:have|are|bring)|our\s+company)(?!\p{L})/iu

const amount = (value) => {
  const digits = value.match(/\d+/)
  return digits ? Number(digits[0]) : numberWords[value.trim().toLowerCase()]
}

function findExperience(lines) {
  const found = []
  for (const line of lines) {
    const { text, section, heading } = line
    if (section === 'benefits' || !(experienceWord.test(text) || /^experiencia/iu.test(heading)))
      continue
    const none = noExperience.exec(text)
    // An advert that promises money "sin experiencia" is not stating a requirement.
    if (none && !/(?<!\p{L})(?:gana|cobra|ingresos)/iu.test(text)) {
      found.push({
        line,
        name: 'No piden experiencia',
        text,
        match: none[0],
        preferred: false,
      })
      continue
    }
    if (aboutCompany.test(text)) continue
    for (const match of text.matchAll(duration)) {
      const before = text.slice(0, match.index)
      if (/(?:mayor(?:es)?|menor(?:es)?|edad)[^,.;]{0,18}$/iu.test(before)) continue
      const near = text.slice(Math.max(0, match.index - 70), match.index + match[0].length + 45)
      if (!experienceWord.test(near) && !/^experiencia/iu.test(heading)) continue
      const min = amount(match[1])
      const max = match[3] ? amount(match[3]) : null
      if (!min || min > 20 || (max && max <= min)) continue
      const isMonths = /^m/iu.test(match[5])
      const unit = isMonths
        ? (value) => (value === 1 ? 'mes' : 'meses')
        : (value) => (value === 1 ? 'año' : 'años')
      const open =
        match[2] ||
        match[4] ||
        /(?:m[ií]nim[oa]?(?:\s+de)?|m[aá]s\s+de|al\s+menos|por\s+lo\s+menos|at\s+least|minimum(?:\s+experience)?(?:\s+of)?|desde|over)\s*$/iu.test(
          before,
        )
      found.push({
        line,
        name: max
          ? `${min} a ${max} ${unit(max)}`
          : /hasta\s*$/iu.test(before)
            ? `Hasta ${min} ${unit(min)}`
            : `${min} ${unit(min)}${open ? ' o más' : ''}`,
        text,
        match: match[0],
      })
      break
    }
  }
  return found
}

/**
 * Finds what the offer asks from the person. Each row carries its own quote in `text`, and
 * in `match` the words of that quote that state the requirement.
 */
export function findGeneralRequirements(allLines) {
  const lines = allLines.map((line) => ({ ...line, text: line.text.slice(0, maxLineLength) }))
  const studies = findStudies(lines).map((study) => ({ ...study, name: careerName(study) }))
  const groups = [
    ['study', studies.length ? studies : findDegree(lines)],
    ['cycle', findCycles(lines)],
    ['language', findLanguages(lines)],
    ['experience', findExperience(lines)],
  ]
  return groups.flatMap(([kind, rows]) => {
    const names = new Set()
    return rows
      .filter(({ name }) => !names.has(name) && names.add(name))
      .slice(0, maxRows[kind])
      .map(({ name, text, match, line, preferred }) => ({
        kind,
        label: labels[kind === 'study' && !studies.length ? 'degree' : kind],
        name,
        preferred: preferred ?? isPreferredLine(line),
        text,
        match,
      }))
  })
}
