// Shared by the browser and the tests. It only counts requirements that the
// analyzer already backed with a quote, and no model takes part in the result.

const rounded = (value) => Math.round(value * 1e6)

/**
 * Orders the missing skills by how many offers each one completes. When no
 * single skill completes an offer, the one that leaves the most offers closest
 * to complete goes first. Ties keep the order in which the offers name them.
 */
export function planPath(offers, ownedSkills) {
  const comparable = offers.filter(({ skills }) => skills.length)
  const owned = new Set(ownedSkills)
  const isCovered = ({ skills }) => skills.every((name) => owned.has(name))
  const start = comparable.filter(isCovered).map(({ id }) => id)
  const steps = []

  for (;;) {
    const pending = comparable
      .map(({ skills }) => skills.filter((name) => !owned.has(name)))
      .filter((missing) => missing.length)
    if (!pending.length) break
    const [best] = [...new Set(pending.flat())]
      .map((skill) => {
        const asking = pending.filter((missing) => missing.includes(skill))
        return {
          skill,
          completed: asking.filter((missing) => missing.length === 1).length,
          closeness: rounded(asking.reduce((total, missing) => total + 1 / missing.length, 0)),
        }
      })
      .sort(
        (first, second) => second.completed - first.completed || second.closeness - first.closeness,
      )
    const before = new Set(comparable.filter(isCovered).map(({ id }) => id))
    owned.add(best.skill)
    const covered = comparable.filter(isCovered).map(({ id }) => id)
    steps.push({
      skill: best.skill,
      offers: comparable.filter(({ skills }) => skills.includes(best.skill)).map(({ id }) => id),
      completes: covered.filter((id) => !before.has(id)),
      covered: covered.length,
    })
  }

  return { total: comparable.length, start, steps }
}
