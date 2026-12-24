import test from 'node:test'
import assert from 'node:assert/strict'
import { compareAttempts, markAdded, sameAnswer } from '../shared/progress.mjs'

const added = (first, second) =>
  markAdded(first, second)
    .filter((segment) => segment.added)
    .map(({ text }) => text)

test('marks only what the second attempt adds and never changes its text', () => {
  const first = 'En el colegio hicimos una feria y uno no vino.'
  const second = `${first} Yo atendí los puestos y vendimos 60 panes.`
  assert.deepEqual(added(first, second), ['Yo atendí los puestos y vendimos 60 panes.'])
  for (const [before, after] of [
    [first, second],
    ['', 'Hola,  mundo.\nOtra línea.'],
    ['uno dos tres', 'cero uno, dos y tres cuatro'],
  ])
    assert.equal(
      markAdded(before, after)
        .map(({ text }) => text)
        .join(''),
      after,
    )
})

test('punctuation, capitals and accents are not an improvement', () => {
  assert.ok(sameAnswer('hola, soy Luis', 'Hola soy  luis.'))
  assert.deepEqual(added('el practico rapido', 'Él practicó, rápido.'), [])
})

test('says what was gained with the words that show it', () => {
  const { gained, missing } = compareAttempts(
    'story',
    'Siempre explico bien y la gente me entiende.',
    'En mis prácticas mi jefe no entendía el reporte. Le mostré tres pedidos. Al final lo revisa solo.',
  )
  assert.deepEqual(
    gained.map(({ id, quote }) => [id, quote]),
    [
      ['example', 'En mis prácticas mi jefe no entendía el reporte'],
      ['action', 'Le mostré tres pedidos'],
      ['number', 'Le mostré tres pedidos'],
      ['result', 'Al final lo revisa solo'],
    ],
  )
  assert.deepEqual(missing, [])
})

test('what was already in the first attempt is not counted as gained', () => {
  const { gained, missing } = compareAttempts(
    'case',
    'Primero cuento otra vez.',
    'Primero cuento otra vez y le aviso a mi jefa.',
  )
  assert.deepEqual(gained, [])
  assert.deepEqual(
    missing.map(({ id }) => id),
    ['follow'],
  )
})

test('everyday words are not taken for figures or past actions', () => {
  const { gained } = compareAttempts('story', '', 'Yo soy así, también me fui a los dos lados.')
  assert.ok(!gained.some(({ id }) => id === 'number'))
  assert.deepEqual(compareAttempts('gap', '', 'No sé, casi todo aquí está bien.').gained, [])
})

test('long answers are compared quickly', () => {
  const long = 'aaaa '.repeat(4000)
  const startedAt = performance.now()
  compareAttempts('story', long, `${long} fin`)
  compareAttempts('story', 'x'.repeat(1500), 'é'.repeat(1500))
  assert.ok(performance.now() - startedAt < 500)
})
