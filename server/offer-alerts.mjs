import { clauseBefore, offerLines } from './offer-lines.mjs'

const maxQuoteLength = 320

const money = '(?:(?:s\\/\\.?|usd|us\\$|\\$)\\s?\\d|\\d+\\s*(?:nuevos\\s+)?soles)'
// Second person speaks to the candidate. "El analista deberá pagar" may be a task,
// so the third person also needs an amount or a hiring cost.
const mustDo =
  '(?:deber[aá]s|debes|tienes\\s+que|tendr[aá]s\\s+que|hay\\s+que|se\\s+requiere|necesitas|es\\s+necesario|solo\\s+(?:debes|tienes\\s+que))'
const theyMust = '(?:deber[aá]n?|deben?|tienen?\\s+que|tendr[aá]n?\\s+que)'
const weAsk = '(?:se\\s+(?:solicita|pide|requiere|cobra)|solicitamos|pedimos|requerimos|cobramos)'
const someWords = '(?:\\p{L}+\\s+){0,2}'
const payVerb = '(?:abonar|pagar|depositar|yapear|plinear|transferir|cancelar)'
const payment = '(?:pago|abono|dep[oó]sito|transferencia|yape|plin)'
const the = '(?:la\\s+|el\\s+|tu\\s+|su\\s+|los\\s+|las\\s+)?'
const hiringCost =
  '(?:inscripci[oó]n|capacitaci[oó]n|inducci[oó]n|curso|uniforme|carn[eé]t?|fotocheck|ex[aá]men(?:es)?|matr[ií]cula|antecedentes|certificados?|vacante|cupo)'
const anyCost = `(?:${hiringCost}|registro|materiales|kit|tr[aá]mites?|contrato|afiliaci[oó]n|expediente)`

const easyTask =
  '(?:(?:dar(?:le)?|da|dando|dejar|dejando)\\s+(?:un\\s+)?(?:likes?|me\\s+gusta|rese[nñ]as?)|(?:calificar|calificando|puntuar|valorar)\\s+(?:hoteles|productos|videos|aplicaciones|apps|negocios))'
const paid = '(?:gana|cobra|pago|pagamos|comisi[oó]n(?:es)?|s\\/)'

const companyPays =
  /(?<!\p{L})(?:empresa\s+(?:asume|cubre|paga|se\s+hace\s+cargo)|(?:asumid|cubiert|pagad)[oa]s?\s+por|a\s+cargo\s+de\s+la\s+empresa|cubrimos|asumimos|te\s+pagamos)(?!\p{L})/iu
// "Registrar el pago de inscripción de los alumnos" is a task, not a request.
const isTask =
  /^(?!(?:realizar|efectuar|hacer|enviar|abonar|pagar|depositar|yapear|plinear|transferir|cancelar|reservar|separar|asegurar|traer|llevar)\s)(?:\p{L}{2,}(?:ar|er|ir)|apoyo|registro|gesti[oó]n|control|an[aá]lisis|elaboraci[oó]n|manejo)\s|(?<!\p{L})(?:proveedores|clientes|alumnos|planillas?|impuestos|tributos|sunat)(?!\p{L})/iu
const isIncome =
  /(?<!\p{L})(?:bono|(?<!primer\s)sueldo|salario|remuneraci[oó]n|comisi[oó]n(?:es)?)(?!\p{L})/iu
const notCharged = (text) => companyPays.test(text) || isTask.test(text)

const rules = [
  {
    id: 'payment',
    label: 'Pide un pago',
    unless: notCharged,
    patterns: [
      `${mustDo}\\s+${someWords}${payVerb}`,
      `${theyMust}\\s+${someWords}${payVerb}[^.!?]{0,40}(?:${money}|${hiringCost})`,
      `${weAsk}\\s+(?:un|una|el|la)\\s+(?:${payment}|cuota|garant[ií]a|inversi[oó]n)`,
      `(?:abonando|pagando|depositando|yapeando|plineando|transfiriendo)\\s+${someWords}${money}`,
      `(?:${hiringCost}|kit(?:\\s+de\\s+\\p{L}+)?|materiales)\\s+(?:tiene|tienen|cuesta|cuestan)\\s+(?:un\\s+)?(?:costo|precio|valor)?\\s*(?:de\\s+)?${money}`,
      `${mustDo}\\s+${someWords}(?:realizar|efectuar|hacer|enviar)\\s+(?:un|tu)\\s+${payment}`,
      `(?:abona|deposita|yapea|plinea|transfiere|${payVerb})\\s+${someWords}${money}`,
      `(?:realiza|realizar|efect[uú]a|efectuar|haz|hacer|env[ií]a|enviar)\\s+${someWords}${payment}[^.!?]{0,30}${money}`,
      `(?:pago|costo|abono|cuota|dep[oó]sito|inversi[oó]n|garant[ií]a)\\s+(?:[uú]nico\\s+|previo\\s+)?(?:de|por|del|para)\\s+${the}${hiringCost}`,
      `(?:reserva|reservar|separa|separar|asegura|asegurar|aparta|apartar)\\s+(?:tu|su|el|la)\\s+(?:cupo|vacante|puesto|plaza)[^.!?]{0,40}(?:${money}|${payment})`,
      `(?:yape|plin)\\s*(?:\\/\\s*(?:yape|plin)\\s*)?(?:al|:)?\\s*(?:n[uú]mero\\s+)?9\\d{2}\\s?\\d{3}\\s?\\d{3}`,
    ],
  },
  {
    id: 'payment',
    label: 'Pide un pago',
    unless: (text) => notCharged(text) || isIncome.test(text),
    patterns: [
      `(?:pago|costo|abono|cuota)\\s+(?:de|por|del|para)\\s+${the}${anyCost}[^.!?]{0,25}${money}`,
      `${money}[\\d.,]*\\s*(?:soles\\s+)?(?:por|para)\\s+(?:gastos\\s+de\\s+)?${the}${anyCost}`,
    ],
  },
  {
    id: 'sensitive-data',
    label: 'Pide datos sensibles',
    patterns: [
      '(?:foto|fotograf[ií]a|copia|imagen|escaneo)\\s+(?:\\p{L}+\\s+){0,3}(?:dni|documento\\s+de\\s+identidad|pasaporte|carn[eé]t?\\s+de\\s+extranjer[ií]a)',
      '(?:env[ií]a|env[ií]anos|enviar|adjunta|adjuntar|comparte|proporciona|ind[ií]canos|br[ií]ndanos)\\s+(?:\\p{L}+\\s+){0,3}(?:dni|n[uú]mero\\s+de\\s+cuenta|cuenta\\s+bancaria|n[uú]mero\\s+de\\s+tarjeta|datos\\s+bancarios|clave|contrase[nñ]a|cvv|c[oó]digo\\s+(?:de\\s+verificaci[oó]n|sms))',
      '(?:n[uú]mero\\s+de\\s+tarjeta|cvv|clave\\s+de\\s+(?:banco|cuenta|token))',
    ],
  },
  {
    id: 'whatsapp-only',
    label: 'El contacto es solo por WhatsApp',
    patterns: ['(?:solo|s[oó]lo|[uú]nicamente|exclusivamente)(?!\\p{L})[^.!?]{0,60}whatsapp'],
  },
  {
    id: 'telegram',
    label: 'Te lleva a conversar por Telegram',
    patterns: [
      '(?:escr[ií]be|escribir|escribiendo|cont[aá]cta|comun[ií]ca|h[aá]bla|agr[eé]ga|post[uú]la|informes|entrevista|solo|[uú]nicamente)\\p{L}*[^.!?]{0,50}telegram',
      'telegram[^.!?]{0,60}(?:tareas|ganancias|comisi[oó]n|pagos?)',
    ],
  },
  {
    id: 'easy-money',
    label: 'Promete ganancias poco realistas',
    patterns: [
      '(?:dinero\\s+f[aá]cil|ingresos\\s+ilimitados|ganancias\\s+garantizadas|ingresos?\\s+garantizados?|gana\\s+dinero\\s+desde\\s+(?:tu\\s+)?casa|gana\\s+hasta\\s+(?:s\\/|usd|\\$)|sin\\s+experiencia[^.!?]{0,40}gana)',
      'gan(?:a|ar|ar[aá]s)\\s+(?:\\p{L}+\\s+){0,2}(?:s\\/\\.?|usd|\\$)\\s?(?:[1-9]\\d{2,}|\\d+[.,]\\d{3})[^.!?]{0,30}(?:diari[oa]s?|al\\s+d[ií]a|por\\s+d[ií]a)',
      'gan(?:a|ar|ar[aá]s)\\s+(?:\\p{L}+\\s+){0,2}(?:s\\/\\.?|usd|\\$)\\s?(?:[1-9]\\d{3,}|\\d+[.,]\\d{3})[^.!?]{0,20}(?:semanal(?:es)?|a\\s+la\\s+semana|por\\s+semana)',
      `${easyTask}[^.!?]{0,60}${paid}`,
      `${paid}[^.!?]{0,60}${easyTask}`,
    ],
  },
].map((rule) => ({
  ...rule,
  patterns: rule.patterns.map(
    (source) => new RegExp(`(?<!\\p{L})(?:${source})(?!\\p{L}{4})`, 'giu'),
  ),
}))

const deniedNearby =
  /(?<!\p{L})(?:no|nunca|jam[aá]s|tampoco|ni|ning[uú]n[ao]?|sin)(?!\p{L})(?:\s+\S+){0,5}\s*$/iu
const deniedOrder = /(?<!\p{L})(?:no|nunca|jam[aá]s|tampoco)\s+(?:\S+\s+)?$/iu
const startsWithOrder = new RegExp(`^${mustDo}(?!\\p{L})`, 'iu')
const nothingOwed =
  /^[^.,;]{0,25}?(?<!\p{L})(?:es\s+gratuit|son\s+gratuit|gratis|no\s+(?:es\s+necesari|se\s+(?:cobra|pide|solicita|requiere|exige)|tiene\s+costo))/iu
// "Si alguien te pide un pago, repórtalo" warns about scams instead of being one.
const warning =
  /(?<!\p{L})si\s+(?:alguien|te|le|les|una?|recibes)(?!\p{L})[^.!?]{0,60}(?:pid|solicit|exig|cobr)/iu

function isDenied(text, match) {
  const before = clauseBefore(text, match.index)
  // "Sin experiencia debes abonar" denies the experience, not the payment.
  const denied = startsWithOrder.test(match[0]) ? deniedOrder : deniedNearby
  const reason = before.replace(/(?<!\p{L})sin\s+experiencia(?!\p{L})/giu, '')
  return denied.test(reason) || nothingOwed.test(text.slice(match.index + match[0].length))
}

const freeEmail = /[\w.+-]+@(?:gmail|hotmail|outlook|yahoo|live)\.[a-z.]+/i

const quote = (text) =>
  text.length <= maxQuoteLength ? text : `${text.slice(0, maxQuoteLength - 1).trimEnd()}…`

/** Quotes the line behind each scam signal. Absence is not proof of safety. */
function breaksRule({ patterns, unless }, text) {
  return (
    !warning.test(text) &&
    !unless?.(text) &&
    patterns.some((pattern) => [...text.matchAll(pattern)].some((match) => !isDenied(text, match)))
  )
}

/** An amount the candidate has to pay must never be read as the salary. */
export function asksForPayment(text) {
  return rules.some((rule) => rule.id === 'payment' && breaksRule(rule, text))
}

export function detectOfferAlerts(cleanedText) {
  const lines = offerLines(cleanedText).map(({ text }) => text)
  const alerts = rules.flatMap((rule) => {
    const line = lines.find((text) => breaksRule(rule, text))
    return line ? [{ id: rule.id, label: rule.label, text: quote(line) }] : []
  })
  const found = alerts.filter(
    ({ id }, index) => alerts.findIndex((alert) => alert.id === id) === index,
  )
  // Many small businesses use Gmail, so it only adds weight to another signal.
  const email = found.length ? lines.find((text) => freeEmail.test(text)) : null
  if (email) found.push({ id: 'free-email', label: 'Usa un correo gratuito', text: quote(email) })
  return found
}
