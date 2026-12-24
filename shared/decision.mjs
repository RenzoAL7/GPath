// Turns what the analyzer already found into a decision for each offer. It only counts
// quoted technical requirements; it does not predict who gets the job.

const order = ['first', 'prepare', 'later', 'check', 'open', 'closed', 'stop']

const list = (values) =>
  values.length < 2
    ? (values[0] ?? '')
    : `${values.slice(0, -1).join(', ')} y ${values[values.length - 1]}`

const lacking = (missing) => `Te falta${missing.length > 1 ? 'n' : ''} ${list(missing)}.`

const lowerFirst = (value) => value.charAt(0).toLocaleLowerCase('es') + value.slice(1)

/** `skills` is null when the person has not shared a CV or marked any skill. */
export function decideOffer({ alerts, closed = null, technical, general, skills }) {
  if (alerts.length) {
    const serious = alerts.some(({ id }) => id === 'payment' || id === 'sensitive-data')
    return {
      level: 'stop',
      title: serious ? 'No postules' : 'Confirma la empresa antes',
      detail: `Posible estafa: ${list(alerts.map(({ label }) => lowerFirst(label)))}.`,
    }
  }
  if (closed)
    return {
      level: 'closed',
      title: 'Ya cerró',
      detail: `La página dice: «${closed.text}» Te sirve para practicar.`,
    }
  if (!technical.length)
    return {
      level: 'check',
      title: 'Revisa si cumples el perfil',
      detail: general.length
        ? `No pide herramientas técnicas. Pide ${list([...new Set(general.map(({ label }) => lowerFirst(label)))])}.`
        : 'La oferta no detalla qué pide. Pregúntalo antes de postular.',
    }
  if (!skills) return { level: 'open', title: null, detail: `Pide ${list(technical)}.` }

  const missing = technical.filter((name) => !skills.includes(name))
  const owned = technical.length - missing.length
  const years = general.find(
    ({ kind, name, preferred }) => kind === 'experience' && !preferred && /^\d/.test(name),
  )
  const experience = years ? ` Piden ${years.name} de experiencia.` : ''
  if (!missing.length)
    return {
      level: 'first',
      title: 'Postula primero',
      detail: `Tienes todo lo técnico.${experience}`,
    }
  const count = `Tienes ${owned} de ${technical.length} requisitos técnicos.`
  if (owned >= technical.length / 2)
    return {
      level: 'prepare',
      title: `Postula y prepara ${missing.length > 2 ? 'lo que te falta' : list(missing)}`,
      detail: `${count}${missing.length > 2 ? ` ${lacking(missing)}` : ''}${experience}`,
    }
  return {
    level: 'later',
    title: 'Déjala para después',
    detail: `${count} ${lacking(missing)}${experience}`,
  }
}

/** Best options first. Offers with the same decision keep the order they came in. */
export function sortByDecision(items) {
  return [...items].sort(
    (first, second) => order.indexOf(first.decision.level) - order.indexOf(second.decision.level),
  )
}
