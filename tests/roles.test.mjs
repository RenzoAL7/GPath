import test from 'node:test'
import assert from 'node:assert/strict'
import { interviewRounds } from '../shared/interview.mjs'
import { roleFamily } from '../shared/roles.mjs'

const rounds = (role) =>
  interviewRounds({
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

test('recognizes the job from everyday titles', () => {
  for (const [title, id] of Object.entries({
    cajero: 'cashier',
    'Cajera part time': 'cashier',
    'Analista de datos junior': 'data',
    'Practicante de BI': 'data',
    'Supervisor de ventas': 'leader',
    'Asesora comercial': 'sales',
    'Soporte técnico': 'support',
    'Desarrollador web': 'tech',
    mozo: 'food',
    'Auxiliar de almacén': 'warehouse',
    'Repartidor en moto': 'driver',
    'Enfermera técnica': 'health',
    'Asistente administrativo': 'office',
    'Recepcionista de hotel': 'service',
    Astronauta: 'any',
    '': 'any',
  }))
    assert.equal(roleFamily(title).id, id, title)
})

test('a job title is enough to practice, and every round gets harder', () => {
  for (const role of ['cajero', 'Analista de datos', 'Astronauta']) {
    const all = rounds(role)
    assert.ok(all.length >= 2)
    assert.deepEqual(
      all[0].map(({ level }) => level),
      [1, 2, 3, 4],
    )
    for (const round of all)
      assert.ok(round.every(({ level }, index) => !index || level > round[index - 1].level))
    const ids = all.flat().map(({ id }) => id)
    assert.equal(new Set(ids).size, ids.length)
    assert.ok(all.flat().every(({ points }) => points.length === 3))
  }
})

test('nothing is attributed to an offer when there is only a job title', () => {
  for (const { quote, note, question } of rounds('cajero').flat()) {
    assert.equal(quote, null)
    assert.doesNotMatch(`${question} ${note ?? ''}`, /la oferta/i)
  }
})
