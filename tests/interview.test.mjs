import test from 'node:test'
import assert from 'node:assert/strict'
import { extractOfferFacts } from '../server/analyzer.mjs'
import { interviewRounds } from '../shared/interview.mjs'
import { decideOffer, sortByDecision } from '../shared/decision.mjs'

const situations = (text) => extractOfferFacts(text).situations
const ids = (text) => situations(text).map(({ id }) => id)

const offer = (changes = {}) => ({
  role: 'Practicante de datos',
  fromRole: false,
  technical: [],
  general: [],
  situations: [],
  salary: 'S/ 2,000',
  workMode: 'Presencial',
  quotes: {},
  skills: null,
  fromCv: false,
  ...changes,
})
const skill = (name, line = null, example = false) => ({ name, line, example })
const cycle = { kind: 'cycle', label: 'Ciclo', name: 'Desde 6.º ciclo', text: 'Desde 6to ciclo.' }

test('finds the situations an offer mentions, each with its quote', () => {
  assert.deepEqual(
    situations('Atención al cliente en tienda.\nTrabajo en equipo y bajo presión.\nProactividad.'),
    [
      { id: 'customers', text: 'Atención al cliente en tienda.' },
      { id: 'pressure', text: 'Trabajo en equipo y bajo presión.' },
      { id: 'teamwork', text: 'Trabajo en equipo y bajo presión.' },
      { id: 'initiative', text: 'Proactividad.' },
    ],
  )
})

test('ignores benefits, what the company says about itself and what it does not need', () => {
  for (const text of [
    'Beneficios:\nCapacitaciones en liderazgo',
    'Promovemos un ambiente de trabajo colaborativo.',
    'Celebraciones por cumplimiento de metas.',
    'Bring decisions to leadership.',
    'No es necesario tener cartera de clientes.',
    'Manejo de Excel.',
  ])
    assert.deepEqual(ids(text), [], text)
})

test('the first round goes up one level at a time and quotes the offer', () => {
  const [round] = interviewRounds(
    offer({
      technical: ['SQL', 'Power BI'],
      quotes: { SQL: 'Manejo de SQL.', 'Power BI': 'Tableros en Power BI.' },
      situations: [{ id: 'teamwork', text: 'Trabajo en equipo.' }],
      skills: [skill('SQL', 'Crucé ventas con SQL.', true)],
      fromCv: true,
    }),
  )
  assert.deepEqual(
    round.map(({ id }) => id),
    ['opening', 'tool-SQL', 'data-wrong', 'gap-Power BI'],
  )
  assert.deepEqual(
    round.map(({ level }) => level),
    [1, 2, 3, 4],
  )
  assert.equal(round[1].quote, 'Manejo de SQL.')
  assert.match(round[1].tip, /«Crucé ventas con SQL»\./)
  // A usual case of the job is never shown as something the offer says.
  assert.equal(round[2].quote, null)
  assert.match(round[2].note, /común en este puesto/)
  assert.match(round[3].question, /Pedimos Power BI y no lo vemos en tu CV/)
  assert.doesNotMatch(round[3].sent, /CV/)
})

test('questions are about experience and behavior, not a technical exam', () => {
  const all = interviewRounds(
    offer({ technical: ['SQL', 'Python', 'Excel'], general: [cycle], skills: [skill('SQL')] }),
  ).flat()
  assert.ok(all.every(({ points, avoid }) => points.length === 3 && avoid))
  assert.ok(!all.some(({ question }) => /JOIN|sintaxis|función de|comando/i.test(question)))
})

test('works without a CV and for offers without technical requirements', () => {
  const [round] = interviewRounds(offer({ general: [cycle] }))
  assert.equal(round.length, 4)
  assert.ok(round.some(({ id, quote }) => id === 'cycle' && quote === 'Desde 6to ciclo.'))
  assert.ok(
    !interviewRounds(offer({ technical: ['SQL'] }))
      .flat()
      .some(({ id }) => /^gap/.test(id)),
  )
  assert.equal(interviewRounds(offer())[0].length, 4)
})

test('never repeats a question and the same offer gives the same practice', () => {
  const input = offer({
    technical: ['SQL', 'Python', 'Excel', 'Docker'],
    general: [cycle, { ...cycle, name: '7.º ciclo' }],
    situations: ['customers', 'detail', 'pressure', 'unknown'].map((id) => ({ id, text: id })),
    skills: [skill('SQL')],
  })
  const rounds = interviewRounds(input)
  const all = rounds.flat().map(({ id }) => id)
  assert.equal(new Set(all).size, all.length)
  assert.ok(rounds.every((round) => round.length >= 2 && round.length <= 4))
  assert.ok(!all.includes('mistake'), 'the detail question already asks about a mistake')
  assert.deepEqual(interviewRounds(input), rounds)
})

test('one question covers what the offer leaves out', () => {
  const closing = interviewRounds(offer({ salary: null, workMode: null }))
    .flat()
    .find(({ id }) => id === 'closing')
  assert.match(closing.note, /no aclara el sueldo ni la modalidad/)
  assert.deepEqual(closing.points.slice(0, 2), [
    'Cuál es el rango de sueldo',
    'Si es presencial, híbrido o remoto',
  ])
})

test('technical English is not treated as spoken English', () => {
  const language = (name) =>
    interviewRounds(offer({ general: [{ kind: 'language', label: 'Idioma', name, text: name }] }))
      .flat()
      .find(({ id }) => id === 'language-inglés').question
  assert.equal(language('Inglés intermedio'), '¿Puedes presentarte en inglés?')
  assert.equal(language('Inglés técnico'), '¿Cómo usas el inglés en tu trabajo o tus estudios?')
})

test('decides what to do with each offer from its quoted requirements', () => {
  const decide = (skills, technical = ['SQL', 'Excel', 'Power BI'], changes = {}) =>
    decideOffer({ alerts: [], technical, general: [], skills, ...changes })
  assert.equal(decide(['SQL', 'Excel', 'Power BI']).title, 'Postula primero')
  assert.equal(decide(['SQL', 'Excel']).title, 'Postula y prepara Power BI')
  assert.deepEqual(decide(['SQL']), {
    level: 'later',
    title: 'Déjala para después',
    detail: 'Tienes 1 de 3 requisitos técnicos. Te faltan Excel y Power BI.',
  })
  assert.equal(decide(null).level, 'open')
  assert.equal(decide(['SQL'], []).level, 'check')
  const years = { kind: 'experience', label: 'Experiencia', name: '2 años', preferred: false }
  assert.match(decide(['SQL'], ['SQL'], { general: [years] }).detail, /Piden 2 años de experiencia/)
})

test('an offer with scam signals is never recommended and goes last', () => {
  const scam = (id, label) =>
    decideOffer({ alerts: [{ id, label }], technical: ['Excel'], general: [], skills: ['Excel'] })
  assert.deepEqual(scam('payment', 'Pide un pago'), {
    level: 'stop',
    title: 'No postules',
    detail: 'Posible estafa: pide un pago.',
  })
  assert.equal(
    scam('telegram', 'Te lleva a conversar por Telegram').title,
    'Confirma la empresa antes',
  )
  const items = ['stop', 'later', 'first', 'prepare'].map((level) => ({ decision: { level } }))
  assert.deepEqual(
    sortByDecision(items).map(({ decision }) => decision.level),
    ['first', 'prepare', 'later', 'stop'],
  )
})

test('a closed offer is not recommended, but a scam signal matters more', () => {
  const closed = { text: 'CONVOCATORIA CONCLUIDA.' }
  const decide = (alerts) =>
    decideOffer({ alerts, closed, technical: ['Excel'], general: [], skills: ['Excel'] })
  assert.equal(decide([]).title, 'Ya cerró')
  assert.match(decide([]).detail, /«CONVOCATORIA CONCLUIDA\.»/)
  assert.equal(decide([{ id: 'payment', label: 'Pide un pago' }]).level, 'stop')
})
