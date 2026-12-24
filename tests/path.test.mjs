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

test('orders the skills of real pasted offers', async () => {
  const file = new URL('./fixtures/offers.json', import.meta.url)
  const { offers: descriptions } = JSON.parse(await readFile(file, 'utf8'))
  const analyzer = createOfferAnalyzer()
  const read = await Promise.all(
    descriptions.map((description) =>
      analyzer.analyze({
        targetRole: 'other',
        profile: { level: 'junior', skills: [] },
        description,
      }),
    ),
  )
  const safe = read.filter(({ alerts }) => !alerts.length)
  assert.equal(safe.length, 4)
  const plan = planPath(offers(...safe.map(({ requirements }) => requirements.technical)), [
    'SQL',
    'Excel',
  ])
  assert.deepEqual(plan.start, [4])
  assert.deepEqual(
    plan.steps.map(({ skill, covered }) => [skill, covered]),
    [
      ['Power BI', 3],
      ['Python', 4],
    ],
  )
})
