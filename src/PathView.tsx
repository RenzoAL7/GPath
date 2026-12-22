import type { Ref } from 'react'
import { planPath, type PathStep } from '../shared/path.mjs'
import { CvPicker, Logo, SkillChecks, Stop } from './components'
import {
  countsInPath,
  cvSkill,
  evidenceFor,
  formatList,
  maxOffers,
  offerTitle,
  type SavedOffer,
} from './lib/analysis'
import type { CvProfile } from './lib/cv'

const visibleSteps = 4

function offerCount(count: number) {
  return count === 1 ? '1 oferta' : `${count} ofertas`
}

/** Skills up to the first point where one more offer is complete. */
function nextGoal(steps: PathStep[]) {
  const index = steps.findIndex((step) => step.completes.length)
  return index < 0
    ? null
    : { skills: steps.slice(0, index + 1).map(({ skill }) => skill), covered: steps[index].covered }
}

function headline(total: number, start: number, steps: PathStep[], cv: CvProfile | null) {
  if (!total) return 'Aún no hay requisitos que comparar'
  if (!steps.length)
    return total === 1
      ? 'Ya cumples lo técnico en esta oferta'
      : `Ya cumples lo técnico en las ${total} ofertas`
  if (!cv) return '¿Qué ya manejas?'
  const goal = nextGoal(steps)
  return goal && goal.skills.length <= 3
    ? `Con ${formatList(goal.skills)} pasas de ${start} a ${goal.covered} de ${offerCount(total)}`
    : `Empieza por ${steps[0].skill}`
}

function Meter({ value, total }: { value: number; total: number }) {
  return (
    <>
      <span className="meter" aria-hidden="true">
        {Array.from({ length: total }, (_, index) => (
          <i key={index} className={index < value ? 'on' : undefined} />
        ))}
      </span>{' '}
      {value} de {total}
    </>
  )
}

export function PathView({
  offers,
  cv,
  demo,
  reading,
  cvError,
  titleRef,
  onFile,
  onSkills,
  onToggle,
  onClearCv,
  onOpen,
  onRemove,
  onAdd,
  onExitDemo,
}: {
  offers: SavedOffer[]
  cv: CvProfile | null
  demo: boolean
  reading: boolean
  cvError: string
  titleRef: Ref<HTMLHeadingElement>
  onFile: (file: File) => void
  onSkills: (value: string) => void
  onToggle: (name: string) => void
  onClearCv: () => void
  onOpen: (id: number) => void
  onRemove: (id: number) => void
  onAdd: () => void
  onExitDemo: () => void
}) {
  const counted = offers.filter(countsInPath)
  const { total, start, steps } = planPath(
    counted.map(({ id, result }) => ({ id, skills: result.requirements.technical })),
    cv?.skills.map(({ name }) => name) ?? [],
  )
  const asked = [...new Set(counted.flatMap(({ result }) => result.requirements.technical))]
  const demand = (name: string) =>
    counted.filter(({ result }) => result.requirements.technical.includes(name)).length
  const skills = asked.sort((first, second) => demand(second) - demand(first))
  const titles = (ids: number[]) =>
    formatList(
      counted.filter(({ id }) => ids.includes(id)).map(({ result }) => `«${offerTitle(result)}»`),
    )
  const known = (index: number) => [
    ...skills.filter((name) => cvSkill(name, cv)),
    ...steps.slice(0, index).map(({ skill }) => skill),
  ]
  const shown = steps.slice(0, visibleSteps)
  const later = steps.slice(visibleSteps).map(({ skill }) => skill)

  function practice(step: PathStep, index: number) {
    const [partner] = known(index)
      .map((name) => ({
        name,
        count: counted.filter(
          ({ id, result }) =>
            step.offers.includes(id) && result.requirements.technical.includes(name),
        ).length,
      }))
      .sort((first, second) => second.count - first.count)
    return partner?.count
      ? `Practícala junto con ${partner.name}: ${partner.count === 1 ? 'una oferta pide' : `${partner.count} ofertas piden`} las dos.`
      : null
  }

  return (
    <div className="page">
      <section className="band route-band">
        <div className="band-inner">
          <header className="topbar">
            <Logo />
            {!demo && (
              <button
                className="ghost-action"
                type="button"
                disabled={offers.length >= maxOffers}
                onClick={onAdd}
              >
                {offers.length >= maxOffers ? `Máximo ${maxOffers} ofertas` : 'Agregar otra oferta'}
              </button>
            )}
          </header>
          {demo && (
            <div className="demo-strip">
              <span>
                <strong>Esto es un ejemplo.</strong> Ana y sus ofertas son inventadas.
              </span>
              <button className="primary-action" type="button" onClick={onExitDemo}>
                Probar con mis ofertas
              </button>
            </div>
          )}
          <div className="route-title">
            <h1 ref={titleRef} tabIndex={-1}>
              {headline(total, start.length, steps, cv)}
            </h1>
            {total > 0 && (
              <p role="status">
                {cv
                  ? `Hoy cumples lo técnico en ${start.length} de ${offerCount(total)}.`
                  : 'Marca lo que conoces y tu camino se ordena solo. No necesitas un CV.'}
              </p>
            )}
          </div>
        </div>
      </section>

      <main className="route">
        <div className="path">
          {skills.length > 0 && (
            <section className="known">
              <SkillChecks
                legend={
                  demo
                    ? 'Lo que Ana ya maneja. Marca otra y mira cómo cambia el camino.'
                    : cv?.source === 'pdf'
                      ? 'Esto encontramos en tu CV. Marca lo que falte.'
                      : 'Marca lo que ya manejas'
                }
                skills={skills}
                cv={cv}
                onToggle={onToggle}
              />
              {!demo &&
                (cv ? (
                  <button className="text-action" type="button" onClick={onClearCv}>
                    {cv.source === 'pdf' ? 'Borrar mi CV ahora' : 'Borrar lo que marqué'}
                  </button>
                ) : (
                  <details className="cv-option">
                    <summary>Prefiero usar mi CV en PDF</summary>
                    <div className="route-cv">
                      <p>Se lee en tu navegador y no se envía a nuestro servidor.</p>
                      <CvPicker
                        id="path-cv"
                        cv={cv}
                        reading={reading}
                        error={cvError}
                        onFile={onFile}
                        onSkills={onSkills}
                        onRemove={onClearCv}
                      />
                    </div>
                  </details>
                ))}
            </section>
          )}

          {total > 0 && (
            <ol className="stops" aria-label="Tu camino">
              <Stop
                id="path-today"
                number="✓"
                title="Hoy"
                aside={<Meter value={start.length} total={total} />}
                last={!steps.length}
              >
                <p>
                  {start.length
                    ? `Ya cumples lo técnico en ${titles(start)}.`
                    : cv
                      ? 'Todavía no completas lo técnico de ninguna oferta.'
                      : 'Aún no marcaste nada, así que el camino empieza desde cero.'}
                </p>
              </Stop>
              {shown.map((step, index) => {
                const pair = practice(step, index)
                return (
                  <Stop
                    key={step.skill}
                    id={`path-${index}`}
                    number={index + 1}
                    title={step.skill}
                    aside={<Meter value={step.covered} total={total} />}
                    last={index === shown.length - 1}
                  >
                    <p>
                      {step.completes.length
                        ? `Completas lo técnico de ${titles(step.completes)}.`
                        : `No completa una oferta por sí sola, pero la ${step.offers.length === 1 ? 'pide 1' : `piden ${step.offers.length}`} de ${total}.`}
                      {pair && ` ${pair}`}
                    </p>
                    <details className="quotes">
                      <summary>Ver dónde la piden</summary>
                      <ul>
                        {counted
                          .filter(({ id }) => step.offers.includes(id))
                          .map(({ id, result }) => (
                            <li key={id}>
                              <strong>{offerTitle(result)}:</strong>{' '}
                              <mark>
                                {evidenceFor(step.skill, result.evidence) ??
                                  'Detectado en el texto, sin cita disponible.'}
                              </mark>
                            </li>
                          ))}
                      </ul>
                    </details>
                  </Stop>
                )
              })}
            </ol>
          )}
          {later.length > 0 && <p className="later">Después seguirían {formatList(later)}.</p>}
        </div>

        <aside className="route-aside">
          <section>
            <h2>{demo ? 'Ofertas de ejemplo' : 'Tus ofertas'}</h2>
            <ul className="offer-list">
              {offers.map((offer) => {
                const { alerts, requirements } = offer.result
                const missing = requirements.technical.filter((name) => !cvSkill(name, cv))
                const title = offerTitle(offer.result)
                return (
                  <li key={offer.id} className={alerts?.length ? 'risky' : undefined}>
                    <button className="offer-open" type="button" onClick={() => onOpen(offer.id)}>
                      {title}
                    </button>
                    <p>
                      {alerts?.length
                        ? `Tiene ${alerts.length === 1 ? '1 señal' : `${alerts.length} señales`} de posible estafa. No la contamos.`
                        : !requirements.technical.length
                          ? 'No encontramos requisitos técnicos claros. No la contamos.'
                          : missing.length
                            ? `Te falta ${formatList(missing)}.`
                            : 'Cumples lo técnico.'}
                    </p>
                    {!demo && (
                      <button
                        className="offer-remove"
                        type="button"
                        aria-label={`Quitar ${title}`}
                        onClick={() => onRemove(offer.id)}
                      >
                        Quitar
                      </button>
                    )}
                  </li>
                )
              })}
            </ul>
          </section>
          <section>
            <h2>Cómo contamos</h2>
            <p>
              Solo cuentan los requisitos técnicos citados en cada oferta. No incluye años de
              experiencia, estudios ni lo deseable.
            </p>
            <p>No hace falta cumplir todo para postular: úsalo para decidir qué aprender.</p>
          </section>
        </aside>
      </main>
    </div>
  )
}
