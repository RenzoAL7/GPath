import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createOfferAnalyzer } from '../server/analyzer.mjs'
import { planPath } from '../shared/path.mjs'

const offers = (...skills) => skills.map((list, index) => ({ id: index + 1, skills: list }))

test('puts first the skill that completes the most offers', () => {
  const plan = planPath(
    offers(['SQL', 'Excel', 'Power BI'], ['Excel', 'Power BI'], ['SQL', 'Power BI', 'Python']),
    ['SQL', 'Excel'],
  )
  assert.equal(plan.total, 3)
  assert.deepEqual(plan.start, [])
  assert.deepEqual(plan.steps, [
    { skill: 'Power BI', offers: [1, 2, 3], completes: [1, 2], covered: 2 },
    { skill: 'Python', offers: [3], completes: [3], covered: 3 },
  ])
})

test('completing an offer weighs more than being named more often', () => {
  const plan = planPath(
    offers(['Docker'], ['Python', 'AWS'], ['Python', 'Linux'], ['Python', 'Kafka']),
    [],
  )
  assert.equal(plan.steps[0].skill, 'Docker')
  assert.equal(plan.steps[1].skill, 'Python')
  assert.deepEqual(plan.steps[1].completes, [])
})

test('ignores offers without requirements and ends when everything is covered', () => {
  assert.deepEqual(planPath(offers([], ['SQL']), ['SQL']), { total: 1, start: [2], steps: [] })
  assert.deepEqual(planPath([], []), { total: 0, start: [], steps: [] })
})

test('the result does not depend on who runs it and keeps the input untouched', () => {
  const input = offers(['SQL', 'Python'], ['SQL', 'Excel'])
  const copy = structuredClone(input)
  assert.deepEqual(planPath(input, []), planPath(input, []))
  assert.deepEqual(input, copy)
})

test('the example shows what the real analyzer answers today', async () => {
  const demo = JSON.parse(await readFile(new URL('../shared/demo.json', import.meta.url), 'utf8'))
  const analyzer = createOfferAnalyzer()
  for (const { description, result } of demo.offers) {
    const current = await analyzer.analyze({
      targetRole: 'other',
      profile: { level: 'junior', skills: [] },
      description,
    })
    for (const key of Object.keys(result))
      assert.deepEqual(current[key], result[key], 'Run node scripts/write-demo.mjs')
  }
})
