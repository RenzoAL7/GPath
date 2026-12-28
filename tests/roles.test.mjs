import test from 'node:test'
import assert from 'node:assert/strict'
import { interviewRounds } from '../shared/interview.mjs'
import { internKind, roleFamily } from '../shared/roles.mjs'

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

test('recognizes the area of the company from the title', () => {
  for (const [title, id] of Object.entries({
    'Practicante de datos': 'data',
    'Practicante de inteligencia comercial': 'data',
    'Supervisor de ventas': 'leader',
    'Asistente de jefatura': 'office',
    'Community manager': 'marketing',
    'Project manager': 'projects',
    'Practicante de RR. HH.': 'people',
    'Analista de selección': 'people',
    'Practicante de contabilidad': 'finance',
    'Analista de créditos y cobranzas': 'finance',
    'Asistente de compras': 'logistics',
    'Practicante de comercio exterior': 'logistics',
    'Practicante de trade marketing': 'marketing',
    'Asistente de comunicaciones': 'marketing',
    'Practicante de mejora de procesos': 'operations',
    'Analista de Sistemas Integrados de Gestión': 'operations',
    'Practicante legal': 'legal',
    'Asistente de atención al cliente': 'service',
    'Ejecutiva de cuentas': 'sales',
    'Soporte técnico': 'support',
    'Desarrollador web': 'tech',
    'Practicante de sistemas': 'tech',
    'Asistente administrativo': 'office',
    'Practicante de ingeniería civil': 'any',
    '': 'any',
  }))
    assert.equal(roleFamily(title).id, id, title)
})

test('a job title is enough to practice, and every round gets harder', () => {
  for (const role of ['Practicante de marketing', 'Analista de datos', 'Astronauta']) {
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
  for (const { quote, note, question } of [
    ...rounds('Practicante de marketing'),
    ...rounds('Asistente administrativo'),
  ].flat()) {
    assert.equal(quote, null)
    assert.doesNotMatch(`${question} ${note ?? ''}`, /la oferta/i)
  }
})

test('an internship starts from the studies, not from past jobs', () => {
  for (const [title, kind] of Object.entries({
    'Practicante de marketing': 'student',
    'Prácticas preprofesionales en finanzas': 'student',
    'Practicante pre-profesional de TI': 'student',
    'Practicante profesional de TI': 'graduate',
    'Data Internship': 'student',
    'Analista de buenas prácticas': null,
    'Comunicación interna': null,
    'Asistente legal': null,
  }))
    assert.equal(internKind(title), kind, title)

  const student = rounds('Practicante de marketing')
  assert.deepEqual(
    student[0].map(({ id }) => id),
    ['opening', 'intern-project', 'marketing-comments', 'intern-why-you'],
  )
  assert.match(student[0][0].question, /tus prácticas/)
  const idsOf = (role) =>
    rounds(role)
      .flat()
      .map(({ id }) => id)
  assert.ok(idsOf('Practicante de marketing').includes('intern-exams'))
  assert.ok(!idsOf('Practicante profesional de marketing').includes('intern-exams'))
  assert.ok(!idsOf('Asistente de marketing').some((id) => /^intern/.test(id)))
})
