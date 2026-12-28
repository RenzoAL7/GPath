import test from 'node:test'
import assert from 'node:assert/strict'
import { extractOfferFacts } from '../server/analyzer.mjs'

const read = (text) => extractOfferFacts(text).general
const names = (text, kind) =>
  read(text)
    .filter((item) => !kind || item.kind === kind)
    .map(({ name }) => name)

test('reads degree, term, language and experience, each with its own quote', () => {
  const general = read(
    [
      'Practicante de planeamiento',
      'Requisitos:',
      '- Estudiante de 7º u 8º ciclo de Ingeniería de Sistemas, Economía o carreras afines.',
      '- Inglés intermedio/avanzado (oral y escrito).',
      '- Experiencia mínima de 6 meses en reportes.',
    ].join('\n'),
  )
  assert.deepEqual(
    general.map(({ kind, label, name, preferred }) => ({ kind, label, name, preferred })),
    [
      {
        kind: 'study',
        label: 'Carrera',
        name: 'Ingeniería de Sistemas, Economía o afines',
        preferred: false,
      },
      { kind: 'cycle', label: 'Ciclo', name: '7.º u 8.º ciclo', preferred: false },
      {
        kind: 'language',
        label: 'Idioma',
        name: 'Inglés intermedio o avanzado',
        preferred: false,
      },
      { kind: 'experience', label: 'Experiencia', name: '6 meses o más', preferred: false },
    ],
  )
  assert.equal(general[2].text, 'Inglés intermedio/avanzado (oral y escrito).')
})

test('understands the usual ways of writing the term', () => {
  const cases = {
    'Estudiantes EN CURSO entre 6to, 7mo y 8vo ciclo': '6.º, 7.º u 8.º ciclo',
    'Ser estudiante universitario a partir de 6to ciclo.': 'Desde 6.º ciclo',
    'Estudiantes cursando entre 6to y 8vo ciclo.': 'Entre 6.º y 8.º ciclo',
    'Estudiante de Contabilidad de ciclos 7,8 o 9': '7.º, 8.º o 9.º ciclo',
    'Estudiante de noveno ciclo.': '9.º ciclo',
    'Estudiantes de los últimos ciclos de Derecho.': 'Últimos ciclos',
  }
  for (const [text, expected] of Object.entries(cases))
    assert.deepEqual(names(text, 'cycle'), [expected], text)
  for (const text of [
    'Gestionar el ciclo de vida del colaborador.',
    'Cierre de 2 ciclos de facturación al mes.',
    'Si eres estudiante de último ciclo o egresado, revisa otras vacantes.',
  ])
    assert.deepEqual(names(text, 'cycle'), [], text)
})

test('understands years and months of experience', () => {
  const cases = {
    '4+ años de experiencia en Java.': '4 años o más',
    'Experiencia de dos años en funciones afines.': '2 años',
    'Entre 3 y 5 años de experiencia laboral.': '3 a 5 años',
    'At least 3 years of experience with React.': '3 años o más',
    'Sin experiencia (de 0 a 2 años de experiencia)': 'No piden experiencia',
  }
  for (const [text, expected] of Object.entries(cases))
    assert.deepEqual(names(text, 'experience'), [expected], text)
  for (const text of [
    'Somos una empresa con 15 años de experiencia en el rubro.',
    'Con más de 9 años de experiencia, hemos construido software para bancos.',
    'Mayor de 18 años con experiencia en ventas.',
    'Gana dinero sin experiencia.',
  ])
    assert.deepEqual(names(text, 'experience'), [], text)
})

test('does not turn work areas, benefits or other people into requirements', () => {
  for (const text of [
    'Bachiller con 3 años en ventas y experiencia en marketing.',
    'Apoyarás al área de Administración y Finanzas.',
    'Línea de carrera en Marketing.',
    'Soporte técnico de sistemas para oficinas.',
    'Ayudamos a estudios de arquitectura a armar equipos.',
    'Atención al público con clases de inglés.',
    'Envía tu CV en inglés.',
    'No es necesario inglés avanzado.',
    'Beneficios:\nClases de inglés avanzado\nEstudios de Administración pagados',
  ])
    assert.deepEqual(
      read(text).filter(({ kind }) => kind !== 'experience'),
      [],
      text,
    )
})

test('joins a list of degrees under its heading and drops repeated ones', () => {
  const general = read(
    'Carrera(s):\nCiencia de la Computación\nIngeniería Industrial\nDescripción del puesto\nEstudiantes de Administración, Ciencias de la Computación, Ingeniería Industrial o afines.',
  )
  assert.deepEqual(
    general.map(({ name }) => name),
    ['Administración, Ciencias de la Computación, Ingeniería Industrial o afines'],
  )
  const [block] = read('Carrera(s):\nPsicología\nTrabajo Social')
  assert.equal(block.name, 'Psicología o Trabajo Social')
  assert.equal(block.text, 'Carrera(s): Psicología, Trabajo Social')
})

test('keeps the profiles of a page that gathers several openings', () => {
  assert.deepEqual(
    names(
      'Se requiere: Estudiante de Economía o Estadística\nSe requiere: Estudiante de Derecho\nSe requiere: Estudiantes de Economía, Estadística, Derecho',
      'study',
    ),
    ['Economía o Estadística', 'Derecho'],
  )
})

test('a "Deseable" heading applies to its list and ends at the next heading', () => {
  const facts = extractOfferFacts(
    'Requisitos:\nManejo de SQL\nDeseable:\nPython\nInglés intermedio\nFunciones:\nReportes en Excel',
  )
  assert.deepEqual(facts.technical, ['SQL', 'Excel'])
  assert.deepEqual(facts.preferred, ['Python'])
  assert.equal(facts.general[0].preferred, true)
})

test('a skill the offer says it does not need is not a requirement', () => {
  const facts = extractOfferFacts(
    'No es necesario saber Docker, pero sí SQL. Python no excluyente. No se requiere Excel.',
  )
  assert.deepEqual(facts.technical, ['SQL'])
  assert.deepEqual(facts.preferred, ['Python'])
})

test('keeps amounts and abbreviations inside their sentence', () => {
  const facts = extractOfferFacts('Sueldo: S/. 2,500 mensuales. Egresado de la Univ. con SQL.')
  assert.equal(facts.salary, 'S/. 2,500')
  assert.ok(facts.evidence.some(({ text }) => text === 'Sueldo: S/. 2,500 mensuales.'))
})

test('reads hostile text without stalling', () => {
  const fill = (value) => value.repeat(Math.ceil(39_000 / value.length))
  for (const text of [
    `experiencia 1${'\u00a0'.repeat(39_000)}x`,
    `estudiante ${fill('1 ')}x Marketing`,
    `ciclo 7${fill(', , 7')}`,
    `estudiante de ${fill('Marketing, ( ) ')}`,
    fill('debes pago de la '),
  ]) {
    const startedAt = performance.now()
    read(text)
    assert.ok(performance.now() - startedAt < 1_000)
  }
})

test('says which words of each quote state the requirement', () => {
  const found = extractOfferFacts(
    [
      'Requisitos:',
      'Estudiante de Ingeniería de Sistemas, Industrial o carreras afines, desde 8vo ciclo.',
      'Nivel intermedio de inglés.',
      'Experiencia mínima de 6 meses.',
    ].join('\n'),
  ).general
  assert.deepEqual(
    found.map(({ name, match }) => [name, match]),
    [
      [
        'Ingeniería de Sistemas, Ingeniería Industrial o afines',
        'Ingeniería de Sistemas, Industrial o carreras afines',
      ],
      ['Desde 8.º ciclo', 'desde 8vo ciclo'],
      ['Inglés intermedio', 'intermedio de inglés'],
      ['6 meses o más', '6 meses'],
    ],
  )
  for (const { text, match } of found) assert.ok(text.includes(match), match)
})
