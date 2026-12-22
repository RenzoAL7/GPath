import demo from '../../shared/demo.json'
import { detectSkills } from '../../shared/skills.mjs'
import { parseResult, type SavedOffer } from './analysis'
import type { CvProfile } from './cv'

/** An invented person and invented offers, read beforehand by the real analyzer. */
export const demoOffers: SavedOffer[] = demo.offers.map(({ result }, index) => ({
  id: index + 1,
  result: parseResult(result),
}))

export const demoCv: CvProfile = {
  source: 'pdf',
  label: demo.cv.label,
  skills: detectSkills(demo.cv.text),
}
