import { readFileSync } from 'node:fs'
import { test, expect, type Page } from '@playwright/test'
import { createOfferAnalyzer } from '../../server/analyzer.mjs'

const offerUrl = 'https://careers.example.com/jobs/data-analyst'

const result = {
  input: { type: 'url', originalUrl: offerUrl },
  offer: { title: 'Data Analyst Junior' },
  targetRole: { id: 'other', label: 'Otro' },
  compatibility: { score: 60, label: 'Parcial', recommendation: 'Revisa', scope: 'target' },
  factors: [],
  requirements: {
    technical: ['Python', 'SQL', 'Airflow'],
    preferred: ['Tableau'],
    level: 'Junior',
    location: 'Perú',
    workMode: 'Remoto',
    salary: 'S/ 3,000',
  },
  profile: { provided: false, matched: [], gaps: [] },
  alerts: [],
  evidence: [
    { label: 'Requisito técnico', text: 'Manejo de Python, SQL y Airflow.' },
    { label: 'Deseable', text: 'Deseable: Tableau.' },
    { label: 'Salario', text: 'Salario: S/ 3,000.' },
  ],
  explanation: 'La oferta menciona Python y SQL.',
  limitations: ['El análisis depende del texto público disponible.'],
}

/** Builds a small valid PDF, so the real browser reader runs in these tests. */
function pdf(lines: string[]) {
  const escaped = lines.map((line) => `(${line.replace(/[()\\]/g, '\\$&')}) Tj T*`).join('\n')
  const stream = `BT /F1 12 Tf 72 720 Td 16 TL\n${escaped}\nET`
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
  ]
  let body = '%PDF-1.4\n'
  const offsets = objects.map((object, index) => {
    const offset = body.length
    body += `${index + 1} 0 obj\n${object}\nendobj\n`
    return offset
  })
  const start = body.length
  body += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`
  for (const offset of offsets) body += `${String(offset).padStart(10, '0')} 00000 n \n`
  body += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${start}\n%%EOF\n`
  return Buffer.from(body, 'latin1')
}

const cvLines = [
  'CV de una persona ficticia para pruebas automaticas',
  'Proyecto de ventas con consultas en SQL para cruzar pedidos.',
  'Automatizacion de reportes con Python y limpieza de datos.',
  'Tambien presente resultados al equipo comercial.',
]

function mockAnalysis(page: Page, json: unknown = result) {
  return page.route('**/api/analyze', (route) => route.fulfill({ json }))
}

async function uploadCv(page: Page, buffer = pdf(cvLines), name = 'cv-ana-prueba.pdf') {
  await page
    .locator('input[type="file"]')
    .setInputFiles({ name, mimeType: 'application/pdf', buffer })
}

const pasted = JSON.parse(
  readFileSync(new URL('../fixtures/offers.json', import.meta.url), 'utf8'),
) as { cv: string[]; offers: string[] }

/** Compares a CV with five pasted offers. The real analyzer answers here, without the API limit. */
async function compareFiveOffers(page: Page) {
  const analyzer = createOfferAnalyzer()
  await page.route('**/api/analyze', async (route) =>
    route.fulfill({ json: await analyzer.analyze(route.request().postDataJSON()) }),
  )
  await page.goto('/')
  await uploadCv(page, pdf(pasted.cv))
  await expect(page.getByText(/cv-ana-prueba\.pdf/)).toBeVisible()
  for (const [index, description] of pasted.offers.entries()) {
    if (index) await page.getByRole('button', { name: 'Agregar otra oferta' }).click()
    await page.getByRole('button', { name: '¿El enlace no abre? Pega la descripción.' }).click()
    await page.getByLabel('Descripción de la oferta').fill(description)
    await page.getByRole('button', { name: 'Revisar oferta' }).click()
    await expect(page.locator('.route-band')).toBeVisible()
  }
}

/** Answers like the server does with its model on, or off when there is no review. */
async function mockCoach(page: Page, review?: { comment: string; followUp: string }) {
  const bodies: Record<string, unknown>[] = []
  await page.route('**/api/interview', (route) =>
    route.fulfill({ json: { comments: Boolean(review) } }),
  )
  await page.route('**/api/interview/review', (route) => {
    bodies.push(route.request().postDataJSON())
    return review
      ? route.fulfill({ json: review })
      : route.fulfill({ status: 503, json: { error: 'No hay un modelo disponible.' } })
  })
  return bodies
}

async function readOffer(page: Page) {
  await page.getByLabel('Puesto o enlace de la oferta').fill(offerUrl)
  await page.getByRole('button', { name: 'Revisar oferta' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Data Analyst Junior' })).toBeVisible()
}

test('starts with the offer, an optional CV and a keyboard-visible focus', async ({ page }) => {
  await page.goto('/')
  await page.keyboard.press('Tab')
  await expect(page.locator('.brand')).toBeFocused()
  await expect(page.locator('.brand')).toHaveCSS('outline-style', 'solid')
  await expect(page).toHaveTitle('GrowPath — Ruta para postular')
  await expect(
    page.getByRole('heading', { name: 'Simula tu entrevista y mejora cada respuesta.' }),
  ).toBeVisible()
  await expect(page.getByText(/no se envía a nuestro servidor/)).toBeVisible()
  await expect(page.getByLabel('Descripción de la oferta')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Prefiero escribir mis habilidades' })).toHaveCount(
    0,
  )
  await page.getByRole('button', { name: 'Simular entrevista' }).click()
  await expect(page.getByRole('alert')).toHaveText(
    'Escribe un puesto, por ejemplo cajero, o pega el enlace de una oferta.',
  )
  await expect(page.getByLabel('Puesto o enlace de la oferta')).toBeFocused()
})

test('the real API turns a pasted offer into the five-stop route', async ({ page }, testInfo) => {
  await page.goto('/')
  await page.getByRole('button', { name: '¿El enlace no abre? Pega la descripción.' }).click()
  await page
    .getByLabel('Descripción de la oferta')
    .fill(
      'Buscamos Data Analyst Junior con Python y SQL. Trabajo remoto para Perú. Salario: S/ 3,000.',
    )
  await page.getByRole('button', { name: 'Revisar oferta' }).click()
  for (const name of ['¿Es confiable?', 'Lo que piden', 'Lo que te falta', 'Qué destacar']) {
    await expect(page.getByRole('heading', { name })).toBeVisible()
  }
  await expect(page.getByRole('heading', { name: 'Postula' })).toBeVisible()
  await expect(page.getByText(/No encontramos pedidos de pago/)).toBeVisible()
  await expect(page.getByText(/Eso no garantiza/)).toBeVisible()
  await expect(page.getByRole('button', { name: /Python/ })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Ver oferta original' })).toHaveCount(0)
  await expect(page.getByText(/Pegaste esta oferta a mano/)).toBeVisible()
  await page.screenshot({
    path: `artifacts/ruta-sin-cv-${testInfo.project.name}.png`,
    fullPage: true,
  })
})

test('each requirement opens the quote that supports it', async ({ page }) => {
  await mockAnalysis(page)
  await page.goto('/')
  await readOffer(page)
  const python = page.getByRole('button', { name: /Python/ })
  await expect(python).toHaveAttribute('aria-expanded', 'true')
  await expect(page.locator('mark')).toHaveText('Manejo de Python, SQL y Airflow.')
  await page.getByRole('button', { name: /Tableau/ }).click()
  await expect(python).toHaveAttribute('aria-expanded', 'false')
  await expect(page.locator('mark')).toHaveText('Deseable: Tableau.')
  await expect(page.getByRole('link', { name: 'Ver oferta original' })).toHaveAttribute(
    'href',
    offerUrl,
  )
})

test('shows scam signals with their quotes and never calls an offer safe', async ({
  page,
}, testInfo) => {
  await mockAnalysis(page, {
    ...result,
    alerts: [
      {
        id: 'payment',
        label: 'Pide un pago',
        text: 'Deberás abonar S/ 80 por el curso de inducción.',
      },
      {
        id: 'sensitive-data',
        label: 'Pide datos sensibles',
        text: 'Envía una foto de tu DNI.',
      },
    ],
  })
  await page.goto('/')
  await readOffer(page)
  await expect(page.getByText('Encontramos 2 señales de posible estafa')).toBeVisible()
  await expect(page.getByText('«Deberás abonar S/ 80 por el curso de inducción.»')).toBeVisible()
  await expect(page.getByText(/No pagues ni envíes tu DNI/)).toBeVisible()
  await expect(page.getByText(/oferta segura/i)).toHaveCount(0)
  await page.screenshot({
    path: `artifacts/ruta-alerta-${testInfo.project.name}.png`,
    fullPage: true,
  })
})

test('a real PDF is compared in the tab and never reaches the server', async ({
  page,
}, testInfo) => {
  const bodies: string[] = []
  const blocked: string[] = []
  page.on('console', (message) => {
    if (/content security policy/i.test(message.text())) blocked.push(message.text())
  })
  page.on('request', (request) => {
    const data = request.postData()
    if (data) bodies.push(data)
  })
  await mockAnalysis(page)
  await page.goto('/')
  await uploadCv(page)
  await expect(page.getByText(/cv-ana-prueba\.pdf/)).toBeVisible()
  await readOffer(page)

  await expect(page.getByText('Tienes 2 de 3 técnicos')).toBeVisible()
  await expect(page.getByRole('button', { name: /Python.*Lo tienes/ })).toBeVisible()
  await expect(page.getByRole('button', { name: /Airflow.*Te falta/ })).toBeVisible()
  await expect(page.getByRole('button', { name: /Tableau.*Te falta/ })).toBeVisible()
  await expect(
    page.locator('.requirement-quotes').getByText(/Automatizacion de reportes con Python/),
  ).toBeVisible()
  await expect(page.getByText(/Airflow.* es requisito/)).toBeVisible()
  await expect(page.getByText(/Tableau.* es deseable/)).toBeVisible()
  await expect(page.getByText(/Tu mejor ejemplo es «/)).toBeVisible()

  expect(bodies).toEqual([
    JSON.stringify({
      targetRole: 'other',
      profile: { level: 'junior', skills: [] },
      url: offerUrl,
    }),
  ])
  expect(bodies.join(' ')).not.toMatch(/ventas|Automatizacion|cv-ana/)
  expect(blocked).toEqual([])
  if (testInfo.project.name === 'mobile') await page.setViewportSize({ width: 320, height: 800 })
  await expect
    .poll(() =>
      page.evaluate(
        () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
      ),
    )
    .toBe(true)
  await page.screenshot({ path: `artifacts/ruta-cv-${testInfo.project.name}.png`, fullPage: true })
})

test('the CV can be deleted and added again without reading the offer twice', async ({ page }) => {
  let calls = 0
  await page.route('**/api/analyze', (route) => {
    calls++
    return route.fulfill({ json: result })
  })
  await page.goto('/')
  await readOffer(page)
  await expect(page.getByText(/Agrega tu CV/)).toBeVisible()
  await expect(page.getByText('Lo tienes')).toHaveCount(0)

  await uploadCv(page)
  await expect(page.getByText('Tienes 2 de 3 técnicos')).toBeVisible()
  await page.getByRole('button', { name: 'Borrar mi CV ahora' }).click()
  await expect(page.getByText(/Comparado con/)).toHaveCount(0)
  await expect(page.getByText('Tienes 2 de 3 técnicos')).toHaveCount(0)
  await expect(page.getByText(/Agrega tu CV/)).toBeVisible()
  expect(calls).toBe(1)
})

test('a reload deletes the CV', async ({ page }) => {
  await page.goto('/')
  await uploadCv(page)
  await expect(page.getByText(/cv-ana-prueba\.pdf/)).toBeVisible()
  await page.reload()
  await expect(page.getByText(/cv-ana-prueba\.pdf/)).toHaveCount(0)
})

test('skills can be typed when there is no usable PDF', async ({ page }) => {
  await mockAnalysis(page)
  await page.goto('/')
  await uploadCv(page, pdf([]))
  await page.getByRole('button', { name: 'Prefiero escribir mis habilidades' }).click()
  await page.getByLabel('Tus habilidades, separadas por comas').fill('sql, airflow')
  await page.getByRole('button', { name: 'Usar' }).click()
  await readOffer(page)
  await expect(page.getByText('Tienes 2 de 3 técnicos')).toBeVisible()
  await page.getByRole('button', { name: /SQL/ }).click()
  await expect(page.getByText('lo indicaste tú.')).toBeVisible()
})

test('explains CVs it cannot use', async ({ page }) => {
  await page.goto('/')
  await uploadCv(page, pdf([]))
  await expect(page.getByRole('alert')).toContainText('Parece un PDF escaneado')
  await uploadCv(page, Buffer.alloc(2_000_001, 'a'))
  await expect(page.getByRole('alert')).toContainText('pesa más de 2 MB')
  await uploadCv(page, Buffer.from('esto no es un pdf'), 'notas.pdf')
  await expect(page.getByRole('alert')).toContainText('no es un PDF')
  await uploadCv(
    page,
    pdf(['Experiencia atendiendo clientes en tienda durante dos veranos seguidos']),
  )
  await expect(page.getByRole('alert')).toContainText('No reconocimos habilidades')
})

test('uses one source at a time and turns a LinkedIn search into an offer', async ({
  page,
}, testInfo) => {
  await page.route('**/api/analyze', async (route) => {
    expect(route.request().postDataJSON().url).toBe('https://www.linkedin.com/jobs/view/4463490846')
    await route.fulfill({ json: result })
  })
  await page.goto('/')
  await page
    .getByLabel('Puesto o enlace de la oferta')
    .fill('https://www.linkedin.com/jobs/search-results/?currentJobId=4463490846')
  await page.getByRole('button', { name: '¿El enlace no abre? Pega la descripción.' }).click()
  await expect(page.getByLabel('Descripción de la oferta')).toBeFocused()
  await expect(page.getByLabel('Puesto o enlace de la oferta')).toHaveCount(0)
  await page.screenshot({
    path: `artifacts/inicio-descripcion-${testInfo.project.name}.png`,
    fullPage: true,
  })
  await page.getByRole('button', { name: 'Usar un puesto o un enlace' }).click()
  await expect(page.getByLabel('Descripción de la oferta')).toHaveCount(0)
  await expect(page.getByLabel('Puesto o enlace de la oferta')).toHaveValue(
    /currentJobId=4463490846$/,
  )
  await page.getByRole('button', { name: 'Revisar oferta' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Data Analyst Junior' })).toBeVisible()
})

test('accepts the LinkedIn links from the recommended list and emails', async ({ page }) => {
  const urls: string[] = []
  await page.route('**/api/analyze', async (route) => {
    urls.push(route.request().postDataJSON().url)
    await route.fulfill({ json: result })
  })
  for (const link of [
    'https://www.linkedin.com/jobs/collections/recommended/?currentJobId=4463490846',
    'https://www.linkedin.com/comm/jobs/view/4463490846?otpToken=secret',
  ]) {
    await page.goto('/')
    await page.getByLabel('Puesto o enlace de la oferta').fill(link)
    await page.getByRole('button', { name: 'Revisar oferta' }).click()
    await expect(page.getByRole('heading', { level: 1, name: 'Data Analyst Junior' })).toBeVisible()
  }
  expect(urls).toEqual([
    'https://www.linkedin.com/jobs/view/4463490846',
    'https://www.linkedin.com/jobs/view/4463490846',
  ])
})

test('explains when a LinkedIn URL is only a search without a selected offer', async ({ page }) => {
  await page.goto('/')
  await page
    .getByLabel('Puesto o enlace de la oferta')
    .fill('https://www.linkedin.com/jobs/search-results/?keywords=data%20engineer')
  await expect(page.getByText(/Ese enlace es una búsqueda de LinkedIn/)).toBeVisible()
  await expect(page.getByRole('button', { name: 'Revisar oferta' })).toBeDisabled()
})

test('keeps the loading state visible while a request is pending', async ({ page }) => {
  let release: (() => void) | undefined
  const pending = new Promise<void>((resolve) => {
    release = resolve
  })
  await page.route('**/api/analyze', async (route) => {
    await pending
    await route.fulfill({ json: result })
  })
  await page.goto('/')
  await page.getByLabel('Puesto o enlace de la oferta').fill(offerUrl)
  const startedAt = Date.now()
  await page.getByRole('button', { name: 'Revisar oferta' }).click()
  await expect(page.getByRole('status')).toContainText('Estamos armando tu ruta')
  await expect(page.getByLabel('Progreso del análisis')).toContainText('Leyendo la oferta')
  release?.()
  await expect(page.getByRole('heading', { level: 1, name: 'Data Analyst Junior' })).toBeVisible()
  expect(Date.now() - startedAt).toBeGreaterThanOrEqual(850)
  await expect(page.getByRole('heading', { level: 1, name: 'Data Analyst Junior' })).toBeFocused()
})

test('offers a retry when reading fails and shows the wait time at the limit', async ({ page }) => {
  let calls = 0
  await page.route('**/api/analyze', (route) => {
    calls++
    if (calls === 1) return route.fulfill({ status: 503, body: '{}' })
    if (calls === 2)
      return route.fulfill({
        status: 429,
        json: {
          error: 'Hiciste varios análisis seguidos. Espera 42 segundos y vuelve a intentarlo.',
        },
      })
    return route.fulfill({ json: result })
  })
  await page.goto('/')
  await page.getByLabel('Puesto o enlace de la oferta').fill(offerUrl)
  await page.getByRole('button', { name: 'Revisar oferta' }).click()
  await expect(page.getByRole('alert')).toContainText('No pudimos analizar la oferta')
  await page.getByRole('button', { name: 'Reintentar lectura' }).click()
  await expect(page.getByRole('alert')).toContainText('Espera 42 segundos')
  await expect(page.getByLabel('Puesto o enlace de la oferta')).toHaveValue(offerUrl)
  await page.getByRole('button', { name: 'Reintentar lectura' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Data Analyst Junior' })).toBeVisible()
})

test('adding another offer returns to the start and keeps the CV', async ({ page }) => {
  await mockAnalysis(page)
  await page.goto('/')
  await uploadCv(page)
  await expect(page.getByText(/cv-ana-prueba\.pdf/)).toBeVisible()
  await readOffer(page)
  await page.getByRole('button', { name: 'Agregar otra oferta' }).click()
  await expect(page.getByLabel('Puesto o enlace de la oferta')).toHaveValue('')
  await expect(page.getByText(/cv-ana-prueba\.pdf/)).toBeVisible()
})

const manyGaps = {
  ...result,
  requirements: {
    ...result.requirements,
    technical: ['Python', 'SQL', 'MongoDB', 'Airflow'],
    preferred: ['BigQuery', 'GCP'],
  },
}

test('groups what is missing and picks real experience as the example', async ({
  page,
}, testInfo) => {
  await mockAnalysis(page, manyGaps)
  await page.goto('/')
  await uploadCv(
    page,
    pdf([
      'Lenguajes: Python, SQL, Java, Go, JavaScript.',
      'Proyecto de ventas: cruce de pedidos con SQL y reportes mensuales.',
    ]),
  )
  await expect(page.getByText(/cv-ana-prueba\.pdf/)).toBeVisible()
  await readOffer(page)
  const missing = page.locator('.plain-list li')
  await expect(missing).toHaveCount(2)
  await expect(missing.first()).toContainText('MongoDB y Airflow son requisitos')
  await expect(missing.first()).toContainText('Si manejas alguno, agrégalo a tu CV')
  await expect(missing.last()).toContainText('BigQuery y GCP son deseables')
  await expect(page.getByText(/Prepara|prepara/)).toHaveCount(0)
  const demonstrate = page.getByText(/Tu mejor ejemplo es/)
  await expect(demonstrate).toContainText('Proyecto de ventas')
  await expect(demonstrate).toContainText('Conecta con SQL')
  await expect(demonstrate).not.toContainText('Lenguajes:')
  await expect(page.getByText(/Separa 2 habilidades deseables/)).toBeVisible()
  await page.screenshot({
    path: `artifacts/ruta-sin-repetir-${testInfo.project.name}.png`,
    fullPage: true,
  })
})

test('does not demand proof when the CV only lists tools', async ({ page }) => {
  await mockAnalysis(page, manyGaps)
  await page.goto('/')
  await uploadCv(page, pdf(['Lenguajes: Python, SQL, Java, Go, JavaScript, TypeScript, Docker.']))
  await expect(page.getByText(/cv-ana-prueba\.pdf/)).toBeVisible()
  await readOffer(page)
  await expect(page.getByText(/Tu CV ya menciona Python y SQL\. Si te preguntan/)).toBeVisible()
  await expect(page.getByText(/Tu mejor ejemplo es/)).toHaveCount(0)
})

test('the CV picker and the requirements work from the keyboard', async ({ page }) => {
  await mockAnalysis(page)
  await page.goto('/')
  await page.getByLabel('Puesto o enlace de la oferta').fill(offerUrl)
  await page.getByRole('button', { name: '¿El enlace no abre? Pega la descripción.' }).focus()
  await page.keyboard.press('Tab')
  await expect(page.locator('#home-cv')).toBeFocused()
  await expect(page.locator('.cv-drop')).toHaveCSS('outline-style', 'solid')
  await page.getByRole('button', { name: 'Revisar oferta' }).focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { level: 1, name: 'Data Analyst Junior' })).toBeFocused()
  const sql = page.getByRole('button', { name: /SQL/ })
  await sql.focus()
  await expect(sql).toHaveCSS('outline-style', 'solid')
  await page.keyboard.press('Enter')
  await expect(sql).toHaveAttribute('aria-expanded', 'true')
})

test('narrow layout has no horizontal overflow and records a real screenshot', async ({
  page,
}, testInfo) => {
  await page.goto('/')
  await page.screenshot({ path: `artifacts/inicio-${testInfo.project.name}.png`, fullPage: true })
  await page.setViewportSize({ width: 320, height: 720 })
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
    .toBeLessThanOrEqual(320)
  await page.screenshot({
    path: `artifacts/inicio-320-${testInfo.project.name}.png`,
    fullPage: true,
  })
})

test('the moon switches between light and dark and remembers the choice', async ({
  page,
}, testInfo) => {
  await mockAnalysis(page)
  const canvas = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor)
  await page.goto('/')
  const light = await canvas()
  await page.getByRole('button', { name: 'Cambiar a modo oscuro' }).focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('button', { name: 'Cambiar a modo claro' })).toBeFocused()
  const dark = await canvas()
  expect(dark).not.toBe(light)

  await page.reload()
  expect(await canvas()).toBe(dark)
  await page.screenshot({
    path: `artifacts/oscuro-inicio-${testInfo.project.name}.png`,
    fullPage: true,
  })

  await readOffer(page)
  await expect(page.getByRole('button', { name: 'Cambiar a modo claro' })).toBeVisible()
  await page.screenshot({
    path: `artifacts/oscuro-oferta-${testInfo.project.name}.png`,
    fullPage: true,
  })
  await page.getByRole('button', { name: 'Cambiar a modo claro' }).click()
  expect(await canvas()).toBe(light)
})

test('starts dark when the device is dark', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.goto('/')
  await expect(page.getByRole('button', { name: 'Cambiar a modo claro' })).toBeVisible()
})

async function noOverflowAt320(page: Page) {
  await page.setViewportSize({ width: 320, height: 800 })
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
    .toBeLessThanOrEqual(320)
}

test('five pasted offers say where to apply first and what to learn', async ({
  page,
}, testInfo) => {
  await compareFiveOffers(page)
  const title = page.getByRole('heading', { level: 1 })
  await expect(title).toHaveText('Con Power BI pasas de 1 a 3 de 4 ofertas')
  await expect(title).toBeFocused()
  await expect(page.getByRole('button', { name: 'Máximo 5 ofertas' })).toBeDisabled()
  const decisions = page.getByRole('region', { name: 'A cuál postular primero' })
  const rows = decisions.getByRole('listitem')
  await expect(rows.first()).toContainText('Asistente de reportes')
  await expect(rows.first()).toContainText('Postula primero.')
  await expect(rows.nth(1)).toContainText('Postula y prepara Power BI.')
  await expect(rows.last()).toContainText('No postules. Posible estafa: pide un pago')
  await expect(
    page.getByRole('button', { name: 'Simular entrevista de Digitador de datos desde casa' }),
  ).toHaveCount(0)
  await page.screenshot({
    path: `artifacts/camino-${testInfo.project.name}.png`,
    fullPage: true,
  })

  await page.getByRole('checkbox', { name: 'Power BI' }).check()
  await expect(title).toHaveText('Con Python pasas de 3 a 4 de 4 ofertas')
  await page.getByRole('button', { name: 'Digitador de datos desde casa', exact: true }).click()
  await expect(page.getByText('Encontramos 2 señales de posible estafa')).toBeVisible()
  await expect(page.getByRole('button', { name: /^(Simular|Practicar)/ })).toHaveCount(0)
  await page.getByRole('button', { name: 'Volver a mi camino' }).click()
  await noOverflowAt320(page)
  await page.screenshot({
    path: `artifacts/camino-320-${testInfo.project.name}.png`,
    fullPage: true,
  })
})

test('the real API shows degree, term and language even without technical requirements', async ({
  page,
}, testInfo) => {
  await page.goto('/')
  await page.getByRole('button', { name: '¿El enlace no abre? Pega la descripción.' }).click()
  await page
    .getByLabel('Descripción de la oferta')
    .fill(
      [
        'Programa de prácticas',
        'Requisitos:',
        'Estudiante de Administración, Economía o carreras afines, desde 6to ciclo.',
        'Inglés intermedio a avanzado.',
      ].join('\n'),
    )
  await page.getByRole('button', { name: 'Revisar oferta' }).click()
  const study = page.getByRole('button', { name: /Administración, Economía o afines Carrera/ })
  await expect(study).toHaveAttribute('aria-expanded', 'true')
  await expect(page.locator('mark')).toHaveText(
    'Estudiante de Administración, Economía o carreras afines, desde 6to ciclo.',
  )
  await expect(page.getByRole('button', { name: /Desde 6.º ciclo/ })).toBeVisible()
  await page.getByRole('button', { name: /Inglés intermedio a avanzado Idioma/ }).click()
  await expect(page.locator('mark')).toHaveText('Inglés intermedio a avanzado.')
  await expect(page.getByText(/No hay requisitos técnicos que comparar/)).toBeVisible()
  await expect(page.getByText(/deja a la vista en tu CV tu carrera, tu ciclo/)).toBeVisible()
  await noOverflowAt320(page)
  await page.screenshot({
    path: `artifacts/ruta-perfil-320-${testInfo.project.name}.png`,
    fullPage: true,
  })
})

test('a CV is only compared with the technical requirements', async ({ page }) => {
  await mockAnalysis(page, {
    ...result,
    requirements: {
      ...result.requirements,
      technical: ['SQL'],
      preferred: [],
      general: [
        {
          kind: 'cycle',
          label: 'Ciclo',
          name: 'Desde 7.º ciclo',
          preferred: false,
          text: 'Estudiante desde 7mo ciclo.',
        },
        {
          kind: 'language',
          label: 'Idioma',
          name: 'Inglés avanzado',
          preferred: true,
          text: 'Deseable: inglés avanzado.',
        },
      ],
    },
  })
  await page.goto('/')
  await uploadCv(page)
  await expect(page.getByText(/cv-ana-prueba.pdf/)).toBeVisible()
  await readOffer(page)
  await expect(page.getByRole('button', { name: /SQL Técnico/ })).toContainText('Lo tienes')
  await expect(page.getByRole('button', { name: /Desde 7.º ciclo Ciclo/ })).toContainText(
    'Ver cita',
  )
  await expect(page.getByRole('button', { name: /Inglés avanzado Idioma, deseable/ })).toBeVisible()
  await expect(page.getByText(/Lo demás revísalo tú: ciclo e idioma/)).toBeVisible()
  await expect(page.getByText(/Te queda revisar ciclo e idioma/)).toBeVisible()
})

test('a job title is enough to practice, improve an answer and see the change', async ({
  page,
}, testInfo) => {
  const bodies = await mockCoach(page, {
    comment: 'Contaste que faltó una persona. No dijiste qué hiciste tú.',
    followUp: '¿Cómo atendieron con una persona menos?',
  })
  await page.goto('/')
  await expect(page.getByText('Una IA lee tu respuesta, te dice qué faltó')).toBeVisible()
  await page.getByLabel('Puesto o enlace de la oferta').fill('cajero')
  await expect(page.getByRole('button', { name: 'Simular entrevista' })).toBeEnabled()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { level: 1 })).toBeFocused()
  await expect(page.getByText('Cajero', { exact: true })).toBeVisible()
  await expect(page.getByText('Con comentarios de una IA')).toBeVisible()
  await expect(page.getByText('Pregunta 1 de 4 · Para empezar')).toBeVisible()
  await expect(page.getByText(/La lee una IA en nuestro servidor/)).toBeVisible()
  await expect(page.getByText(/La oferta dice/)).toHaveCount(0)

  await page.getByRole('button', { name: 'No sé qué responder' }).click()
  await expect(page.getByRole('heading', { name: 'Una buena respuesta incluye' })).toBeFocused()
  await expect(page.locator('.coach')).toHaveCount(0)
  await page.getByRole('button', { name: 'Ver qué mejoró' }).click()
  await expect(page.getByRole('alert')).toHaveText('Escribe tu respuesta, aunque sea corta.')
  await expect(page.getByLabel('Ahora inténtalo tú')).toBeFocused()
  await page.getByRole('button', { name: 'Saltar' }).click()

  const question = page.getByRole('heading', { level: 2 }).first()
  await expect(question).toHaveText(/trabajo en grupo que se complicó/)
  await expect(question).toBeFocused()
  const first = 'En el colegio hicimos una feria y uno no vino.'
  await page.getByLabel('Tu respuesta').fill(first)
  await page.getByRole('button', { name: 'Enviar a la IA' }).click()
  await expect(page.getByRole('heading', { name: 'Comentario de la IA' })).toBeFocused()
  await expect(page.getByText('No dijiste qué hiciste tú.')).toBeVisible()
  await expect(page.getByText(/¿Cómo atendieron con una persona menos\?/)).toBeVisible()
  await expect(page.getByText('Lo escribió una IA y puede equivocarse.')).toBeVisible()
  const retry = page.getByLabel('Mejórala con lo que faltó')
  await expect(retry).toHaveValue(first)
  await page.getByRole('button', { name: 'Ver qué mejoró' }).click()
  await expect(page.getByRole('alert')).toContainText('Todavía es igual a la primera')
  await retry.fill(`${first} Yo atendí su puesto. Al final vendimos 60 panes.`)
  await page.screenshot({
    path: `artifacts/entrevista-pregunta-${testInfo.project.name}.png`,
    fullPage: true,
  })
  await page.getByRole('button', { name: 'Ver qué mejoró' }).click()

  await expect(page.getByRole('heading', { name: 'Tu respuesta ahora tiene más' })).toBeFocused()
  await expect(page.locator('ins')).toHaveText('Yo atendí su puesto. Al final vendimos 60 panes.')
  await expect(page.locator('.gains')).toContainText('Un dato y cómo terminó')
  await expect(page.locator('.gains')).toContainText('«Al final vendimos 60 panes»')
  await page.screenshot({
    path: `artifacts/entrevista-comparacion-${testInfo.project.name}.png`,
    fullPage: true,
  })
  await page.getByRole('button', { name: 'Siguiente pregunta' }).click()
  await expect(question).toHaveText('Cierras caja y te faltan S/ 20. ¿Qué haces?')
  await expect(page.getByText('Pregunta 3 de 4 · Un caso del puesto')).toBeVisible()
  for (let index = 0; index < 2; index++) {
    await page.getByRole('button', { name: 'No sé qué responder' }).click()
    await page.getByRole('button', { name: 'Saltar' }).click()
  }

  await expect(question).toHaveText('Mejoraste 1 de 4 respuestas')
  await expect(page.getByText('Sumaste un dato y cómo terminó')).toBeVisible()
  await noOverflowAt320(page)
  await page.screenshot({
    path: `artifacts/entrevista-resumen-320-${testInfo.project.name}.png`,
    fullPage: true,
  })
  await page.getByRole('button', { name: /Intentarlo: Cierras caja/ }).click()
  await page.getByLabel('Ahora inténtalo tú').fill('Primero cuento otra vez y luego le aviso.')
  await page.getByRole('button', { name: 'Ver qué mejoró' }).click()
  await page.getByRole('button', { name: 'Volver a mi camino' }).click()
  await expect(question).toHaveText('Mejoraste 2 de 4 respuestas')
  await page.getByRole('button', { name: 'Seguir con otras preguntas' }).click()
  await expect(page.getByText('Pregunta 1 de 3 · Tu experiencia')).toBeVisible()

  expect(bodies).toHaveLength(1)
  expect(bodies[0]).toMatchObject({ role: 'Cajero', answer: first })
})

test('without the model the practice keeps every answer in the tab', async ({ page }) => {
  const bodies = await mockCoach(page)
  await page.goto('/')
  await expect(page.getByText('Respondes, ves qué faltó y lo intentas otra vez.')).toBeVisible()
  await compareFiveOffers(page)
  await page.getByRole('button', { name: 'Simular entrevista de Analista de datos junior' }).click()
  await expect(page.getByText('Analista de datos junior', { exact: true })).toBeVisible()
  await expect(page.getByText('No sale de esta pestaña.')).toBeVisible()
  await expect(page.getByText(/\bIA\b/)).toHaveCount(0)
  const question = page.getByRole('heading', { level: 2 }).first()
  await page.getByLabel('Tu respuesta').fill('Me gustan los datos.')
  await page.getByRole('button', { name: 'Revisar mi respuesta' }).click()
  await expect(page.locator('.coach')).toHaveCount(0)
  await page.getByRole('button', { name: 'Saltar' }).click()

  await expect(question).toHaveText('Cuéntame de una vez que usaste SQL para resolver algo.')
  await expect(page.locator('mark')).toHaveText('Manejo de SQL para consultar pedidos.')
  await expect(page.getByText(/En tu CV dice «Crucé pedidos y clientes con SQL/)).toBeVisible()
  await page.getByRole('button', { name: 'Pregunta anterior' }).click()
  await expect(page.getByLabel('Mejórala con lo que faltó')).toHaveValue('Me gustan los datos.')
  await page.getByRole('button', { name: 'Volver a la oferta' }).click()
  await expect(
    page.getByRole('heading', { level: 1, name: 'Analista de datos junior' }),
  ).toBeVisible()
  expect(bodies).toEqual([])
})

test('the server never learns from the practice what the CV lacks', async ({ page }) => {
  const bodies = await mockCoach(page, {
    comment: 'Dijiste que lo aprenderías pronto.',
    followUp: '¿Por dónde empezarías?',
  })
  await mockAnalysis(page)
  await page.goto('/')
  await uploadCv(page)
  await expect(page.getByText(/cv-ana-prueba\.pdf/)).toBeVisible()
  await readOffer(page)
  const panel = page.getByRole('region', { name: 'Simular la entrevista' })
  await expect(panel).toContainText('Te podrían preguntar')
  await expect(panel).toContainText('Una IA lee tu respuesta')
  await expect(panel.getByRole('heading')).toHaveText(/\?$|\.$/)
  await panel.getByRole('button', { name: 'Simular entrevista' }).click()
  for (let index = 0; index < 3; index++) {
    await page.getByRole('button', { name: 'No sé qué responder' }).click()
    await page.getByRole('button', { name: 'Saltar' }).click()
  }
  await expect(page.getByRole('heading', { name: /Airflow y no lo vemos en tu CV/ })).toBeVisible()
  await page.getByLabel('Tu respuesta').fill('Lo aprendería en un curso.')
  await page.getByRole('button', { name: 'Enviar a la IA' }).click()
  await expect(page.getByText('Dijiste que lo aprenderías pronto.')).toBeVisible()
  expect(JSON.stringify(bodies)).not.toMatch(/CV|ventas|Automatizacion/)
})

test('a failed comment leaves the written guide', async ({ page }) => {
  await mockCoach(page, { comment: 'x', followUp: 'x' })
  await page.unroute('**/api/interview/review')
  await page.route('**/api/interview/review', (route) =>
    route.fulfill({ status: 503, json: { error: 'Ocupado.' } }),
  )
  await page.goto('/')
  await page.getByLabel('Puesto o enlace de la oferta').fill('mozo')
  await page.getByRole('button', { name: 'Simular entrevista' }).click()
  await expect(page.getByText(/La lee una IA en nuestro servidor/)).toBeVisible()
  await page.getByLabel('Tu respuesta').fill('Hola, soy Luis.')
  await page.getByRole('button', { name: 'Enviar a la IA' }).click()
  await expect(page.getByRole('status')).toHaveText(
    'Esta vez no pudimos comentarla. Guíate por la lista.',
  )
  await expect(page.getByLabel('Mejórala con lo que faltó')).toBeEditable()
})

test('says how many people are first and shows the guide when there are too many', async ({
  page,
}, testInfo) => {
  let ahead = 2
  let release = () => {}
  await page.route('**/api/interview', (route) =>
    route.fulfill({ json: { comments: true, ahead } }),
  )
  await page.route('**/api/interview/review', async (route) => {
    if (ahead > 2) return route.fulfill({ status: 503, json: { error: 'En espera.', busy: true } })
    await new Promise<void>((resolve) => (release = resolve))
    return route.fulfill({
      json: { comment: 'Contaste cómo saludas.', followUp: '¿Y si hay cola?' },
    })
  })
  await page.goto('/')
  await page.getByLabel('Puesto o enlace de la oferta').fill('cajero')
  await page.getByRole('button', { name: 'Simular entrevista' }).click()
  await page.getByLabel('Tu respuesta').fill('Hola, soy Luis.')
  await page.getByRole('button', { name: 'Enviar a la IA' }).click()
  await expect(page.getByRole('status')).toContainText(
    '2 personas enviaron su respuesta antes que tú',
  )
  const retry = page.getByLabel('Mejórala con lo que faltó')
  await retry.fill('Hola, soy Luis y atendí una bodega.')
  await noOverflowAt320(page)
  await page.screenshot({
    path: `artifacts/entrevista-fila-320-${testInfo.project.name}.png`,
    fullPage: true,
  })
  release()
  await expect(page.getByRole('status')).toContainText('Contaste cómo saludas.')
  await expect(retry).toHaveValue('Hola, soy Luis y atendí una bodega.')

  await page.getByRole('button', { name: 'Saltar' }).click()
  ahead = 3
  await page.getByLabel('Tu respuesta').fill('Ayudé en una feria.')
  await page.getByRole('button', { name: 'Enviar a la IA' }).click()
  await expect(page.getByRole('status')).toHaveText(
    'Hay varias personas antes que tú, así que esta vez no la comentamos. Guíate por la lista.',
  )
  await expect(page.getByLabel('Mejórala con lo que faltó')).toBeEditable()
})

test('the home field explains what it cannot use and moves a pasted description', async ({
  page,
}) => {
  await page.goto('/')
  const field = page.getByLabel('Puesto o enlace de la oferta')
  await field.fill('12')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('alert')).toContainText('Escribe el puesto, por ejemplo: cajero.')
  await expect(field).toBeFocused()
  await field.fill('linkedin.com/jobs/view/1')
  await expect(page.getByRole('alert')).toContainText('enlace HTTPS')
  await field.fill('')

  const description = `Analista de datos\nRequisitos:\n${'Manejo de SQL y Excel. '.repeat(10)}`
  await field.evaluate((element, text) => {
    const data = new DataTransfer()
    data.setData('text', text)
    element.dispatchEvent(
      new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }),
    )
  }, description)
  await expect(page.getByLabel('Descripción de la oferta')).toHaveValue(description.trim())
  await expect(page.getByLabel('Descripción de la oferta')).toBeFocused()
})

test('a closed offer says so and is only used to practice', async ({ page }, testInfo) => {
  await mockCoach(page)
  await mockAnalysis(page, { ...result, closed: { text: 'CONVOCATORIA CONCLUIDA.' } })
  await page.goto('/')
  await readOffer(page)
  await expect(page.getByText('Ya no recibe postulaciones.')).toBeVisible()
  await expect(page.getByText(/«CONVOCATORIA CONCLUIDA\.»/)).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Postula', exact: true })).toHaveCount(0)
  await expect(page.getByRole('heading', { name: 'Busca una vigente' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Ver oferta original' })).toBeVisible()
  await noOverflowAt320(page)
  await page.screenshot({
    path: `artifacts/oferta-cerrada-320-${testInfo.project.name}.png`,
    fullPage: true,
  })
  await page.getByRole('button', { name: 'Simular entrevista', exact: true }).click()
  await expect(page.getByLabel('Tu respuesta')).toBeVisible()
})

test('the practice works from the keyboard, without a CV and for a non-technical offer', async ({
  page,
}) => {
  await mockCoach(page)
  await mockAnalysis(page, {
    ...result,
    offer: { title: 'Atención en tienda' },
    requirements: { ...result.requirements, technical: [], preferred: [] },
    situations: [{ id: 'teamwork', text: 'Trabajo en equipo en tienda.' }],
    evidence: [],
  })
  await page.goto('/')
  await page.getByLabel('Puesto o enlace de la oferta').fill(offerUrl)
  await page.keyboard.press('Enter')
  await page.getByRole('button', { name: 'Simular entrevista', exact: true }).focus()
  await page.keyboard.press('Enter')
  await page.getByLabel('Tu respuesta').focus()
  await page.keyboard.type('Hola, soy Ana.')
  await page.keyboard.press('Tab')
  await expect(page.getByRole('button', { name: 'Revisar mi respuesta' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { name: 'Una buena respuesta incluye' })).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(page.getByLabel('Mejórala con lo que faltó')).toBeFocused()
  await page.keyboard.press('End')
  await page.keyboard.type(' El año pasado atendí una bodega.')
  await page.keyboard.press('Tab')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { name: 'Tu respuesta ahora tiene más' })).toBeFocused()
  await page.keyboard.press('Tab')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { level: 2 }).first()).toBeFocused()
  await expect(page.locator('mark')).toHaveText('Trabajo en equipo en tienda.')
})

test('two offers are compared without a CV by marking known skills', async ({ page }, testInfo) => {
  const offers = [
    ['Data Analyst Junior', ['SQL', 'Python']],
    ['Analista BI', ['SQL', 'Power BI']],
  ] as const
  const bodies: string[] = []
  await page.route('**/api/analyze', (route) => {
    const [title, technical] = offers[bodies.length]
    bodies.push(route.request().postData() ?? '')
    return route.fulfill({
      json: {
        ...result,
        input: { type: 'url', originalUrl: `${offerUrl}-${bodies.length}` },
        offer: { title },
        requirements: { ...result.requirements, technical, preferred: [] },
        evidence: technical.map((name) => ({ label: 'Requisito técnico', text: `Pide ${name}.` })),
      },
    })
  })
  await page.goto('/')
  await readOffer(page)
  await expect(page.getByText('¿Sin CV a la mano? Marca lo que ya manejas')).toBeVisible()
  await page.getByRole('checkbox', { name: 'SQL' }).check()
  await expect(page.getByText('Tienes 1 de 2 técnicos')).toBeVisible()

  await page.getByRole('button', { name: 'Agregar otra oferta' }).click()
  await expect(page.getByText('Ya tienes Data Analyst Junior.')).toBeVisible()
  await page.getByLabel('Puesto o enlace de la oferta').fill(`${offerUrl}-2`)
  await page.getByRole('button', { name: 'Revisar oferta' }).click()
  const title = page.getByRole('heading', { level: 1 })
  await expect(title).toHaveText('Con Python pasas de 0 a 1 de 2 ofertas')
  await expect(page.getByRole('checkbox', { name: 'SQL' })).toBeChecked()
  await page.screenshot({
    path: `artifacts/camino-sin-cv-${testInfo.project.name}.png`,
    fullPage: true,
  })

  await page.getByRole('button', { name: 'Borrar lo que marqué' }).click()
  await expect(title).toHaveText('¿Qué ya manejas?')
  await page.getByRole('checkbox', { name: 'SQL' }).focus()
  await page.keyboard.press('Space')
  await expect(page.getByRole('status')).toHaveText('Hoy cumples lo técnico en 0 de 2 ofertas.')
  await page.getByRole('button', { name: 'Quitar Data Analyst Junior' }).click()
  await expect(title).toHaveText('Con Power BI cumples todo lo técnico que piden')
  await expect(page.getByRole('status')).toHaveText(
    'Hoy tienes 1 de 2 requisitos técnicos de «Analista BI».',
  )
  expect(bodies.join(' ')).not.toMatch(/"skills":\[[^\]]/)
  await noOverflowAt320(page)
})
