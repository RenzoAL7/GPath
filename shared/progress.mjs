// Compares two attempts at the same answer. It looks for concrete signs, each one with the
// words that show it. It never scores the person or decides if the answer is correct.

const start = '(?<!\\p{L})'
const end = '(?!\\p{L})'
const phrase = (source) => new RegExp(`${start}(?:${source})${end}`, 'iu')

// Words that end like a first-person past verb but are not one.
const notPast =
  '(?:qu[eé]|porqu[eé]|as[ií]|aqu[ií]|ah[ií]|all[ií]|s[ií]|m[ií]|ti|casi|caf[eé]|bien|tambi[eé]n|ol[eé]|beb[eé]|comit[eé]|per[uú])'
const past = `(?!${notPast}${end})\\p{L}{2,}(?:é|í)|hice|hicimos|fui|fuimos|pude|pudimos|puse|dije|tuve|tuvimos|propuse|traje|di(?=\\s)|estuve|\\p{L}{2,}(?:amos|imos)(?=\\s+(?:que|el|la|los|las|un|una|todo|a|con|de|en|lo|al))`

const signals = {
  example: {
    label: 'Un ejemplo tuyo',
    missing: 'Un ejemplo que te haya pasado',
    pattern: phrase(
      'una\\s+vez|por\\s+ejemplo|en\\s+(?:mis?|el|la|un|una)\\s+(?:\\p{L}+\\s+)?(?:pr[aá]cticas?|trabajo|curso|proyecto|colegio|universidad|instituto|negocio|bodega|tienda|empresa|barrio|familia|casa|u)|cuando\\s+(?:trabaj|estudi|estaba|era|hac[ií]a|hice|ten[ií]a|empec)\\p{L}*|el\\s+(?:a[nñ]o|mes|verano|ciclo)\\s+pasado|hace\\s+(?:\\d+|un|una|dos|tres|unos|unas|poco)|trabaj[eé]|ayud[eé]\\s+(?:a|en)',
    ),
  },
  action: {
    label: 'Lo que hiciste tú',
    missing: 'Qué hiciste tú, paso a paso',
    pattern: phrase(past),
  },
  number: {
    label: 'Un dato',
    missing: 'Un dato: cuántos, cuánto tiempo o cada cuánto',
    // "Los dos puestos" means both, not a figure.
    pattern:
      /\d+(?:[.,]\d+)*\s*(?:%|\p{L}+)?|(?<!\p{L})(?<!(?:los|las)\s)(?:dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|once|doce|quince|veinte|treinta|cuarenta|cincuenta|cien|cientos|doscient\p{L}+|mil|mitad|doble|triple)(?!\p{L})(?:\s+\p{L}+)?/iu,
  },
  result: {
    label: 'Cómo terminó',
    missing: 'Cómo terminó o qué cambió',
    pattern: phrase(
      'al\\s+final|logr[eé]|logramos|se\\s+logr[oó]|(?:el\\s+)?resultado|desde\\s+(?:entonces|ah[ií]|ese)|gracias\\s+a\\s+eso|qued[oó]|quedaron|se\\s+(?:resolvi[oó]|solucion[oó]|arregl[oó]|fue|fueron)|baj[oó]|subi[oó]|aument[oó]|reduj\\p{L}+|mejor[oó]|terminamos|termin[eé]|(?:ah[ií]|eso|as[ií]|esto)\\s+aprend[ií]|volvi[oó]|cerr[eé]|entregamos|entregu[eé]',
    ),
  },
  plan: {
    label: 'Qué harías',
    missing: 'Qué harías tú, en concreto',
    pattern: phrase(
      '\\p{L}{3,}(?:ar[ií]a|er[ií]a|ir[ií]a)|(?:le|les|lo|la|los|las|me|te)\\s+(?:pregunto|escucho|explico|digo|aviso|ofrezco|muestro|pido|doy|llamo|escribo|propongo|ayudo|disculpo)|(?:escucho|pregunto|reviso|busco|aviso|anoto|cuento|comparo|converso|hablo|llamo|verifico|confirmo|coordino|priorizo)|voy\\s+a\\s+\\p{L}+',
    ),
  },
  order: {
    label: 'Un orden claro',
    missing: 'El orden: qué harías primero y qué después',
    pattern: phrase('primero|luego|despu[eé]s|enseguida|antes\\s+de|por\\s+[uú]ltimo|finalmente'),
  },
  follow: {
    label: 'Cómo confirmas que quedó bien',
    missing: 'Cómo confirmarías que quedó resuelto',
    pattern: phrase(
      '(?:me\\s+aseguro|me\\s+asegurar[ií]a|confirm(?:o|ar[ií]a)|verific(?:o|ar[ií]a)|hago\\s+seguimiento|har[ií]a\\s+seguimiento|para\\s+que\\s+no\\s+(?:se\\s+repita|vuelva|pase)|la\\s+pr[oó]xima\\s+vez|hasta\\s+que\\s+(?:quede|est[eé]|se))',
    ),
  },
  reason: {
    label: 'Un motivo',
    missing: 'Por qué te interesa',
    pattern: phrase(
      'porque|me\\s+(?:interesa|gusta|gustar[ií]a|motiva|llama)|quiero\\s+(?:\\p{L}+)|ya\\s+que|busco\\s+(?:\\p{L}+)',
    ),
  },
}

const signalsByKind = {
  intro: ['example', 'action', 'reason'],
  story: ['example', 'action', 'number', 'result'],
  case: ['plan', 'order', 'follow'],
  gap: ['example', 'action', 'number'],
  fact: [],
}

const maxQuote = 90

/** The part of the answer around the match, cut at commas so it stays short. */
function quoteAround(text, match) {
  const before = text.slice(0, match.index).search(/[^.,;:!?\n]*$/)
  const rest = text.slice(match.index + match[0].length)
  const stop = rest.search(/[.,;:!?\n]/)
  const quote = text
    .slice(before, stop < 0 ? undefined : match.index + match[0].length + stop)
    .replace(/\s+/g, ' ')
    .trim()
  return quote.length <= maxQuote ? quote : `${quote.slice(0, maxQuote - 1).trimEnd()}…`
}

function found(kind, text) {
  return (signalsByKind[kind] ?? []).flatMap((id) => {
    const match = signals[id].pattern.exec(text)
    return match ? [{ id, label: signals[id].label, quote: quoteAround(text, match) }] : []
  })
}

const words = (text) => text.match(/\s+|[^\s]+/g) ?? []
const plain = (word) =>
  word
    .normalize('NFD')
    .replace(/[^\p{L}\p{N}]/gu, '')
    .toLocaleLowerCase('es')

const maxWords = 500

/** Splits the second attempt into `{ text, added }`, comparing it word by word. */
export function markAdded(first, second) {
  const after = words(second)
  const old = words(first).map(plain).filter(Boolean)
  const fresh = after.map(plain)
  const indexes = fresh.flatMap((word, index) => (word ? [index] : []))
  if (old.length > maxWords || indexes.length > maxWords) return [{ text: second, added: false }]
  const rows = Array.from({ length: old.length + 1 }, () => new Uint16Array(indexes.length + 1))
  for (let row = old.length - 1; row >= 0; row -= 1)
    for (let column = indexes.length - 1; column >= 0; column -= 1)
      rows[row][column] =
        old[row] === fresh[indexes[column]]
          ? rows[row + 1][column + 1] + 1
          : Math.max(rows[row + 1][column], rows[row][column + 1])
  const kept = new Set()
  for (let row = 0, column = 0; row < old.length && column < indexes.length;)
    if (old[row] === fresh[indexes[column]]) {
      kept.add(indexes[column])
      row += 1
      column += 1
    } else if (rows[row + 1][column] >= rows[row][column + 1]) row += 1
    else column += 1

  const segments = []
  after.forEach((text, index) => {
    // Spaces follow the word before them, so a run of new words is one highlight.
    const added = fresh[index] ? !kept.has(index) : (segments.at(-1)?.added ?? false)
    if (segments.at(-1)?.added === added) segments.at(-1).text += text
    else segments.push({ text, added })
  })
  // A lone "y" or "de" that was already there would split one new sentence in two.
  segments.forEach((segment, index) => {
    if (segments[index - 1]?.added && segments[index + 1]?.added && plain(segment.text).length < 3)
      segment.added = true
  })
  return segments.reduce((merged, { text, added }) => {
    const last = merged.at(-1)
    // A space at the end of a highlight looks like a mistake.
    if (last && last.added !== added && last.added && last.text !== last.text.trimEnd()) {
      text = last.text.slice(last.text.trimEnd().length) + text
      last.text = last.text.trimEnd()
    }
    if (last?.added === added) last.text += text
    else merged.push({ text, added })
    return merged
  }, [])
}

export function sameAnswer(first, second) {
  return words(first).map(plain).join('') === words(second).map(plain).join('')
}

/** What the second attempt gained and what could still be added. */
export function compareAttempts(kind, first, second) {
  const before = new Set(found(kind, first).map(({ id }) => id))
  const now = found(kind, second)
  const has = new Set(now.map(({ id }) => id))
  return {
    gained: now.filter(({ id }) => !before.has(id)),
    missing: (signalsByKind[kind] ?? [])
      .filter((id) => !has.has(id))
      .map((id) => ({ id, label: signals[id].missing })),
    segments: markAdded(first, second),
  }
}
