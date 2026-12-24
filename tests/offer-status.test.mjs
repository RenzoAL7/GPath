import test from 'node:test'
import assert from 'node:assert/strict'
import { createOfferAnalyzer } from '../server/analyzer.mjs'
import { findClosedNotice } from '../server/offer-status.mjs'

const christmas = Date.UTC(2026, 11, 24, 15)
const closed = (text) => findClosedNotice(text, christmas)?.text ?? null

test('quotes the sentence that says the offer is closed', () => {
  for (const text of [
    'CONVOCATORIA CONCLUIDA.',
    'Ya no puede postular a este proceso.',
    'Esta oferta ya no está disponible.',
    'El proceso de selección ha finalizado.',
    'La vacante fue cerrada.',
    'Ya no se aceptan postulaciones.',
    'No longer accepting applications',
    'This job has expired.',
  ])
    assert.equal(closed(`Analista de datos\n${text}\nManejo de SQL.`), text)
})

test('an open offer is never called closed', () => {
  for (const text of [
    'Una vez que la convocatoria esté cerrada, te escribiremos.',
    'Cuando el proceso haya finalizado, avisaremos.',
    'Experiencia en cierre de ventas.',
    'Titulados con estudios concluidos.',
    'Estudios universitarios concluidos y proceso de titulación.',
    'Postula hasta el 31 de diciembre de 2026.',
    'Si la oferta ya no está disponible, escríbenos.',
  ])
    assert.equal(closed(text), null, text)
})

test('uses the last deadline of the page, until the end of that day in Lima', () => {
  const text = 'Postula hasta el 24 de diciembre del 2026.'
  assert.equal(closed(text), null)
  assert.equal(findClosedNotice(text, Date.UTC(2026, 11, 25, 4))?.text, undefined)
  assert.equal(findClosedNotice(text, Date.UTC(2026, 11, 25, 6)).text, text)
  assert.equal(
    closed('Postula hasta el 1 de agosto de 2026.\nPostula hasta el 5 de enero de 2027.'),
    null,
  )
})

test('reads the LinkedIn notice that is outside the description', async () => {
  const page = (notice) => `<html><body>
    <code id="decoratedJobPostingId"><!--"4463490846"--></code>
    <h1 class="top-card-layout__title">Analista de datos</h1>
    ${notice}
    <div class="description__text">Descripción del puesto: Manejo de SQL y Excel para reportes de ventas.</div>
    </body></html>`
  const read = async (notice) => {
    const url = 'https://www.linkedin.com/jobs/view/4463490846'
    const analyzer = createOfferAnalyzer({
      readOffer: async () => ({ text: page(notice), originalUrl: url }),
    })
    const request = { targetRole: 'other', profile: { level: 'junior', skills: [] }, url }
    return (await analyzer.analyze(request)).closed
  }
  const notice =
    '<figure class="closed-job closed-job--topcard"><figcaption>No longer accepting applications</figcaption></figure>'
  assert.deepEqual(await read(notice), { text: 'No longer accepting applications' })
  assert.equal(await read(''), null)
})
