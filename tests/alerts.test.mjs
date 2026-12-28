import test from 'node:test'
import assert from 'node:assert/strict'
import { detectOfferAlerts, extractOfferFacts } from '../server/analyzer.mjs'
import { detectSkills, mentionsSkill } from '../shared/skills.mjs'

const ids = (text) => detectOfferAlerts(text).map((alert) => alert.id)

test('detects each scam signal and quotes the line behind it', () => {
  const alerts = detectOfferAlerts(
    'Practicante de ventas. Deberás abonar S/ 80 por el curso de inducción. Envía una foto de tu DNI y tu número de cuenta. Postula únicamente escribiendo al WhatsApp del reclutador. Gana dinero desde casa.',
  )
  assert.deepEqual(
    alerts.map((alert) => alert.id),
    ['payment', 'sensitive-data', 'whatsapp-only', 'easy-money'],
  )
  assert.equal(alerts[0].text, 'Deberás abonar S/ 80 por el curso de inducción.')
  assert.equal(alerts[0].label, 'Pide un pago')
})

test('recognizes common variations', () => {
  assert.deepEqual(ids('Debes yapear S/ 50 para reservar tu cupo.'), ['payment'])
  assert.deepEqual(ids('Costo de inscripción: S/ 30.'), ['payment'])
  assert.deepEqual(ids('Adjunta tus datos bancarios al correo.'), ['sensitive-data'])
  assert.deepEqual(ids('Solo atendemos postulantes por WhatsApp.'), ['whatsapp-only'])
  assert.deepEqual(ids('Ingresos ilimitados desde el primer mes.'), ['easy-money'])
})

test('does not flag normal wording in a legitimate offer', () => {
  for (const text of [
    'Pago quincenal y seguro de salud.',
    'Salario: S/ 3,000 mensuales.',
    'Gestionarás pagos a proveedores y conciliación bancaria.',
    'Capacitación pagada por la empresa.',
    'Dudas sobre la oferta al WhatsApp o al correo de selección.',
    'Experiencia con cuentas por cobrar.',
    'Manejo de SQL y Excel. Modalidad híbrida en Lima.',
  ])
    assert.deepEqual(ids(text), [], text)
})

test('recognizes scams that are common in Peru', () => {
  const cases = {
    'Debes realizar un pago de S/ 45 por tus antecedentes policiales.': 'payment',
    'Trae S/. 60 para el examen médico y tu fotocheck.': 'payment',
    'Reserva tu cupo con S/ 50 por Yape.': 'payment',
    'Yapea S/ 25 al 987 654 321 para separar tu entrevista.': 'payment',
    'Los seleccionados deben abonar 45 soles por fotocheck.': 'payment',
    'El kit de trabajo tiene un costo de S/ 70.': 'payment',
    'Sin experiencia deberás abonar S/ 30 por la inducción.': 'payment',
    'No te preocupes, solo debes depositar una garantía que vuelve con tu primer sueldo.':
      'payment',
    'El pago por inscripción no es reembolsable.': 'payment',
    'Agrega a la coordinadora por Telegram para recibir tus tareas.': 'telegram',
    'Gana S/ 200 diarios por dar like a videos.': 'easy-money',
    'Envíanos tu clave para activar tu cuenta sueldo.': 'sensitive-data',
  }
  for (const [text, expected] of Object.entries(cases))
    assert.deepEqual(ids(text), [expected], text)
})

test('does not flag a company that denies charging or warns about scams', () => {
  for (const text of [
    'No pedimos ningún pago por la inscripción.',
    'Nunca solicitamos dinero, datos bancarios ni pagos por capacitación.',
    'No deberás abonar ningún monto.',
    'El examen médico es asumido por la empresa.',
    'La inscripción al proceso es gratuita y no tiene costo.',
    'Si alguien te pide depositar S/ 50 para el examen médico, repórtalo.',
  ])
    assert.deepEqual(ids(text), [], text)
})

test('does not confuse handling payments at work with asking for one', () => {
  for (const text of [
    'Registrar el pago de inscripción de los alumnos.',
    'Analizar el costo de materiales de cada obra.',
    'Realizar el depósito diario de las ventas del local.',
    'El analista deberá pagar las facturas de los servicios.',
    'Bono de S/ 100 por capacitación.',
    'Hacer la transferencia de conocimientos al equipo.',
    'Únete a nuestro canal de Telegram.',
  ])
    assert.deepEqual(ids(text), [], text)
})

test('never presents the amount a scam charges as the salary', () => {
  const charge = 'Debes realizar un pago de S/ 45 por tus antecedentes policiales.'
  const scam = extractOfferFacts(charge)
  assert.equal(scam.salary, null)
  assert.ok(!scam.evidence.some(({ label }) => label === 'Salario'))
  assert.equal(extractOfferFacts(`${charge}\nSueldo: S/ 1,800 mensuales.`).salary, 'S/ 1,800')
})

test('a free email only adds to another signal', () => {
  assert.deepEqual(ids('Envía tu CV a panaderia@gmail.com.'), [])
  assert.deepEqual(ids('Debes abonar S/ 40. Informes: empresa.rrhh@gmail.com.'), [
    'payment',
    'free-email',
  ])
})

test('finds catalog skills in CV text with the line that mentions them', () => {
  const skills = detectSkills(
    'Ana Prueba\nProyecto de ventas con SQL y Excel.\nAutomaticé reportes en Python; usé Git.',
  )
  assert.deepEqual(
    skills.map((skill) => skill.name),
    ['SQL', 'Excel', 'Python', 'Git'],
  )
  assert.equal(skills[0].line, 'Proyecto de ventas con SQL y Excel.')
  assert.equal(skills[2].line, 'Automaticé reportes en Python;')
})

test('does not confuse similar words with skills', () => {
  assert.deepEqual(detectSkills('Excelente comunicación y trabajo en GitHub con JavaScript.'), [
    {
      name: 'JavaScript',
      line: 'Excelente comunicación y trabajo en GitHub con JavaScript.',
      example: true,
    },
  ])
})

test('prefers a line showing a skill in use over a list of tools', () => {
  const skills = detectSkills(
    'Lenguajes: Python, SQL, Java.\nProyecto de ventas: crucé pedidos y clientes con SQL.',
  )
  const find = (name) => skills.find((skill) => skill.name === name)
  assert.equal(find('SQL').line, 'Proyecto de ventas: crucé pedidos y clientes con SQL.')
  assert.equal(find('SQL').example, true)
  assert.equal(find('Python').line, 'Lenguajes: Python, SQL, Java.')
  assert.equal(find('Python').example, false)
})

test('treats bare skill columns and long tool lists as lists', () => {
  const skills = detectSkills('SQL\nManejo de Python, SQL, Java, Docker y Linux en general.')
  assert.ok(skills.every((skill) => skill.example === false))
})

test('matches a requirement to its quote through the catalog aliases', () => {
  assert.equal(mentionsSkill('Power BI', 'Dashboards en PowerBI.'), true)
  assert.equal(mentionsSkill('Java', 'Experiencia en JavaScript.'), false)
  assert.equal(mentionsSkill('Otra cosa', 'Pide otra cosa.'), true)
})

test('recognizes office tools without confusing them with common words', () => {
  const names = (value) => detectSkills(value).map(({ name }) => name)
  assert.deepEqual(names('Excel avanzado y SAP MM. Microsoft Office (Word y PowerPoint).'), [
    'Excel',
    'Word',
    'PowerPoint',
    'SAP',
  ])
  assert.deepEqual(names('Manejo de Canva, Meta Ads y Google Analytics.'), [
    'Google Analytics',
    'Meta Ads',
    'Canva',
  ])
  assert.deepEqual(names('Respuesta ASAP. Word of mouth. Anuncios de Google. Proyecto Canvas.'), [])
})
