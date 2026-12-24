import type { Ref } from 'react'
import { planPath, type PathStep } from '../shared/path.mjs'
import { CvPicker, Topbar, SkillChecks, Stop } from './components'
import { sortByDecision } from '../shared/decision.mjs'
import {
  canPractice,
  countsInPath,
  cvSkill,
  decisionFor,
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
  if (total === 1)
    return steps.length <= 3
      ? `Con ${formatList(steps.map(({ skill }) => skill))} cumples todo lo técnico que piden`
      : `Empieza por ${steps[0].skill}`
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
  reading,
  cvError,
  titleRef,
  onFile,
  onSkills,
  onToggle,
  onClearCv,
  onOpen,
  onPractice,
  onRemove,
  onAdd,
}: {
  offers: SavedOffer[]
  cv: CvProfile | null
  reading: boolean
  cvError: string
  titleRef: Ref<HTMLHeadingElement>
  onFile: (file: File) => void
  onSkills: (value: string) => void
  onToggle: (name: string) => void
  onClearCv: () => void
  onOpen: (id: number) => void
  onPractice: (id: number) => void
  onRemove: (id: number) => void
  onAdd: () => void
}) {
  const counted = offers.filter(countsInPath)
  const { total, start, steps } = planPath(
    counted.map(({ id, result }) => ({ id, skills: result.requirements.technical })),
    cv?.skills.map(({ name }) => name) ?? [],
  )
  const decided = sortByDecision(
    offers.map((offer) => ({ offer, decision: decisionFor(offer.result, cv) })),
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
    if (!partner?.count) return null
    const both = `${partner.count === 1 ? 'una oferta pide' : `${partner.count} ofertas piden`} las dos.`
    return cvSkill(partner.name, cv)
      ? `Practícala con ${partner.name}, que ya manejas: ${both}`
      : `Apréndela junto con ${partner.name}: ${both}`
  }

  return (
    <div className="page">
      <section className="band route-band">
        <div className="band-inner">
          <Topbar>
            <button
              className="ghost-action"
              type="button"
              disabled={offers.length >= maxOffers}
              onClick={onAdd}
            >
              {offers.length >= maxOffers ? `Máximo ${maxOffers} ofertas` : 'Agregar otra oferta'}
            </button>
          </Topbar>
          <div className="route-title">
            <h1 ref={titleRef} tabIndex={-1}>
              {headline(total, start.length, steps, cv)}
            </h1>
            {total > 0 && (
              <p role="status">
                {cv
                  ? total === 1
                    ? `Hoy tienes ${skills.length - steps.length} de ${skills.length} requisitos técnicos de «${offerTitle(counted[0].result)}».`
                    : `Hoy cumples lo técnico en ${start.length} de ${offerCount(total)}.`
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
                  cv?.source === 'pdf'
                    ? 'Esto encontramos en tu CV. Marca lo que falte.'
                    : 'Marca lo que ya manejas'
                }
                skills={skills}
                cv={cv}
                onToggle={onToggle}
              />
              {cv ? (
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
              )}
            </section>
          )}

          <section className="decisions" aria-labelledby="decisions-title">
            <h2 id="decisions-title">{cv ? 'A cuál postular primero' : 'Tus ofertas'}</h2>
            <ul className="offer-list">
              {decided.map(({ offer, decision }) => {
                const title = offerTitle(offer.result)
                return (
                  <li key={offer.id} className={decision.level === 'stop' ? 'risky' : undefined}>
                    <button className="offer-open" type="button" onClick={() => onOpen(offer.id)}>
                      {title}
                    </button>
                    <button
                      className="offer-remove"
                      type="button"
                      aria-label={`Quitar ${title}`}
                      onClick={() => onRemove(offer.id)}
                    >
                      Quitar
                    </button>
                    <p>
                      {decision.title && <strong>{decision.title}.</strong>} {decision.detail}
                    </p>
                    {canPractice(offer.result) && (
                      <button
                        className="text-action"
                        type="button"
                        aria-label={`Practicar la entrevista de ${title}`}
                        onClick={() => onPractice(offer.id)}
                      >
                        Practicar la entrevista
                      </button>
                    )}
                  </li>
                )
              })}
            </ul>
          </section>

          {steps.length > 0 && <h2 className="path-title">Qué aprender y en qué orden</h2>}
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
                        : total === 1
                          ? 'Es uno de los requisitos que te faltan.'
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
            <h2>Cómo decidimos</h2>
            <p>
              Contamos los requisitos técnicos que cumples. Con todos, postula primero. Con la mitad
              o más, postula y prepara lo que falta.
            </p>
            <p>Es una guía: si una oferta te interesa mucho, postula igual.</p>
            <p>
              No contamos las ofertas cerradas ni las que tienen señales de posible estafa. Carrera,
              ciclo e idiomas los ves al abrir cada una.
            </p>
          </section>
        </aside>
      </main>
    </div>
  )
}
