// Regenerates shared/demo.json with the real analyzer, so the example shows
// exactly what the app would answer without spending requests from the API.
import { readFile, writeFile } from 'node:fs/promises'
import { createOfferAnalyzer } from '../server/analyzer.mjs'

const file = new URL('../shared/demo.json', import.meta.url)
const demo = JSON.parse(await readFile(file, 'utf8'))
const analyzer = createOfferAnalyzer()
for (const offer of demo.offers) {
  const {
    input,
    offer: details,
    targetRole,
    requirements,
    alerts,
    evidence,
    limitations,
  } = await analyzer.analyze({
    targetRole: 'other',
    profile: { level: 'junior', skills: [] },
    description: offer.description,
  })
  offer.result = { input, offer: details, targetRole, requirements, alerts, evidence, limitations }
}
await writeFile(file, `${JSON.stringify(demo, null, 2)}\n`)
