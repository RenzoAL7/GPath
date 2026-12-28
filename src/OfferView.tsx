import type { ReactNode, Ref } from 'react'
import { FiExternalLink } from 'react-icons/fi'
import { CvPicker, SkillChecks, Topbar } from './components'
import {
  canPractice,
  cvSkill,
  formatList,
  generalLabels,
  genericDemonstration,
  interviewFor,
  offerTitle,
  personalDemonstration,
  practicePitch,
  safeExternalUrl,
  sampleQuestion,
  visibleOnCv,
  type AnalysisResult,
} from './lib/analysis'
import type { CvProfile } from './lib/cv'
import { offerExcerpt } from './lib/excerpt'

/** "Excel, SQL y 2 más", so an answer of the route fits in one line. */
function shortList(names: string[]) {
  return names.length > 3
    ? `${names.slice(0, 2).join(', ')} y ${names.length - 2} más`
    : formatList(names)
}

function countOf(count: number, one: string, many: string) {
  return `${count} ${count === 1 ? one : many}`
}

/** What the person covers of the technical part, in one or two sentences. */
function verdict(technical: string[], missing: string[]) {
  if (!technical.length) return 'Lo técnico es deseable, no obligatorio.'
  if (!missing.length)
    return technical.length === 1
      ? 'Cumples el requisito técnico que piden.'
      : `Cumples los ${technical.length} requisitos técnicos.`
  return `Cumples ${technical.length - missing.length} de ${countOf(technical.length, 'requisito técnico', 'requisitos técnicos')}. Te ${missing.length === 1 ? 'falta' : 'faltan'} ${formatList(missing)}.`
}

export function OfferView({
  result,
  cv,
  reading,
  cvError,
  comments,
  titleRef,
  action,
  onFile,
  onSkills,
  onToggle,
  onClearCv,
  onPractice,
}: {
  result: AnalysisResult
  cv: CvProfile | null
  reading: boolean
  cvError: string
  /** Whether a model on our server can comment on the answers. */
  comments: boolean
  titleRef: Ref<HTMLHeadingElement>
  action: ReactNode
  onFile: (file: File) => void
  onSkills: (value: string) => void
  onToggle: (name: string) => void
  onClearCv: () => void
  onPractice: () => void
}) {
  const { technical, preferred, general, level, location, workMode, salary } = result.requirements
  const title = offerTitle(result)
  const levelWord = level?.split(' ')[0].toLocaleLowerCase('es')
  const facts = [
    // "Practicante de datos" already says the level.
    levelWord && title.toLocaleLowerCase('es').includes(levelWord) ? null : level,
    location,
    workMode,
    salary?.replace(/\s+/g, '\u00a0'),
  ].filter(Boolean)
  const alerts = result.alerts ?? []
  const skills = [...technical, ...preferred]
  const owned = skills.filter((name) => cvSkill(name, cv))
  const missingTechnical = technical.filter((name) => !cvSkill(name, cv))
  const cvLines = (cv?.skills ?? []).filter(({ name, line }) => line && skills.includes(name))
  const originalUrl = result.input.type === 'url' ? safeExternalUrl(result.input.originalUrl) : null
  const { lines, unquoted } = offerExcerpt(result)
  const profiles = general.filter(({ kind }) => kind === 'study').length
  const cvTip = visibleOnCv(general)
  const practicable = canPractice(result)
  const applyTitle = result.closed
    ? 'Busca una vigente'
    : alerts.length
      ? 'Antes de postular'
      : 'Postula'

  const route = [
    {
      id: 'confiable',
      name: '¿Es confiable?',
      answer: alerts.length
        ? `${countOf(alerts.length, 'señal', 'señales')} de posible estafa`
        : 'No vimos señales de estafa',
      state: alerts.length ? 'danger' : 'done',
    },
    {
      id: 'piden',
      name: 'Lo que piden',
      answer: skills.length
        ? [
            technical.length && countOf(technical.length, 'técnico', 'técnicos'),
            preferred.length && countOf(preferred.length, 'deseable', 'deseables'),
          ]
            .filter(Boolean)
            .join(', ')
        : general.length
          ? `Un perfil: ${generalLabels(general)}`
          : 'No lo detalla',
      state: 'done',
    },
    {
      id: 'falta',
      name: 'Lo que te falta',
      answer: !skills.length
        ? 'Revisa tu perfil'
        : !cv
          ? 'Marca lo que ya manejas'
          : missingTechnical.length
            ? shortList(missingTechnical)
            : 'Nada obligatorio',
      state: skills.length && cv && !missingTechnical.length ? 'done' : 'pending',
    },
    {
      id: 'destacar',
      name: 'Qué destacar',
      answer: owned.length ? shortList(owned) : 'Algo parecido que hiciste',
      state: 'done',
    },
    {
      id: 'postula',
      name: applyTitle,
      answer: result.closed
        ? 'Esta ya cerró'
        : alerts.length
          ? 'Confirma la empresa'
          : originalUrl
            ? 'En la página original'
            : 'Donde la encontraste',
      state: 'last',
    },
  ]

  return (
    <div className="page">
      <header className="band route-band">
        <div className="band-inner">
          <Topbar>{action}</Topbar>
          <div className="route-title">
            <h1 ref={titleRef} tabIndex={-1}>
              {title}
            </h1>
            {facts.length > 0 && <p>{facts.join(' · ')}</p>}
          </div>
          {result.closed && (
            <p className="closed-notice">
              <strong>Ya no recibe postulaciones.</strong> La página dice: «{result.closed.text}»
            </p>
          )}
          <nav aria-label="Tu ruta">
            <ol className="route-strip">
              {route.map(({ id, name, answer, state }) => (
                <li key={id} className={state}>
                  <a href={`#${id}`}>
                    <span>{name}</span> <strong>{answer}</strong>
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        </div>
      </header>

      <main className="offer">
        {practicable && (
          <section className="practice-card" aria-label="Simular la entrevista">
            <p>Te podrían preguntar</p>
            <h2>{sampleQuestion(interviewFor(result, cv))}</h2>
            <button className="primary-action" type="button" onClick={onPractice}>
              Simular entrevista
            </button>
            <p className="note">{practicePitch(comments)}</p>
          </section>
        )}

        <div className="offer-main">
          <section id="confiable" aria-labelledby="confiable-title">
            <h2 id="confiable-title">¿Es confiable?</h2>
            {alerts.length ? (
              <div className="alerts">
                <p className="alerts-title">
                  Encontramos {countOf(alerts.length, 'señal', 'señales')} de posible estafa
                </p>
                <ul>
                  {alerts.map((alert) => (
                    <li key={alert.label}>
                      <strong>{alert.label}</strong>
                      <blockquote>«{alert.text}»</blockquote>
                    </li>
                  ))}
                </ul>
                <p>
                  No pagues ni envíes tu DNI hasta confirmar la oferta en la web oficial de la
                  empresa.
                </p>
              </div>
            ) : (
              <p>
                No encontramos pedidos de pago ni de datos sensibles en el texto. Eso no garantiza
                que la oferta sea real: confirma la empresa antes de enviar tus datos.
              </p>
            )}
          </section>

          <section id="piden" aria-labelledby="piden-title">
            <h2 id="piden-title">Lo que piden</h2>
            {lines.length > 0 && (
              <>
                <ul className="excerpt">
                  {lines.map(({ text, segments, optional }) => (
                    <li key={text}>
                      {segments.map((segment, index) =>
                        segment.marked ? (
                          <mark key={index}>{segment.text}</mark>
                        ) : (
                          <span key={index}>{segment.text}</span>
                        ),
                      )}
                      {optional && <small> Deseable</small>}
                    </li>
                  ))}
                </ul>
                <p className="note">
                  Son frases de la oferta. Subrayamos cada requisito que encontramos.
                </p>
              </>
            )}
            {unquoted.length > 0 && (
              <p>También detectamos {formatList(unquoted)}, sin una cita disponible.</p>
            )}
            {!lines.length && !unquoted.length && (
              <p>No identificamos requisitos claros en el texto.</p>
            )}
            {profiles > 1 && (
              <p className="note">
                Aquí aparece más de un perfil, quizá porque la página reúne varios puestos. Lee cada
                frase para ver a cuál corresponde.
              </p>
            )}
          </section>

          <section id="falta" aria-labelledby="falta-title">
            <h2 id="falta-title">Lo que te falta</h2>
            {skills.length ? (
              <>
                <SkillChecks
                  legend={
                    cv?.source === 'pdf'
                      ? 'Esto encontramos en tu CV. Marca lo que falte.'
                      : 'Marca lo que ya manejas.'
                  }
                  skills={skills}
                  cv={cv}
                  kindOf={(name) => (technical.includes(name) ? 'Técnico' : 'Deseable')}
                  onToggle={onToggle}
                />
                <div role="status">
                  {cv && <p className="verdict">{verdict(technical, missingTechnical)}</p>}
                </div>
                {cv && missingTechnical.length > 0 && practicable && (
                  <p>En la entrevista simulada te preguntamos cómo lo resolverías.</p>
                )}
                {cv && general.length > 0 && (
                  <p className="note">
                    Solo comparamos lo técnico. Lo demás revísalo tú: {generalLabels(general)}.
                  </p>
                )}
                {cvLines.length > 0 && (
                  <details className="quotes">
                    <summary>Ver dónde aparece en tu CV</summary>
                    <ul>
                      {cvLines.map(({ name, line }) => (
                        <li key={name}>
                          <strong>{name}:</strong> {line}
                        </li>
                      ))}
                    </ul>
                  </details>
                )}
                {cv && (
                  <button className="text-action" type="button" onClick={onClearCv}>
                    {cv.source === 'pdf' ? 'Borrar mi CV ahora' : 'Borrar lo que marqué'}
                  </button>
                )}
                {cv?.source === 'pdf' ? (
                  <p className="note">
                    Comparado con <strong>{cv.label}</strong>. Se borra al cerrar o recargar esta
                    pestaña.
                  </p>
                ) : (
                  <div className="cv-row">
                    <p>O compáralo con tu CV. Se lee en tu navegador y no se envía.</p>
                    <CvPicker
                      id="offer-cv"
                      cv={null}
                      reading={reading}
                      error={cvError}
                      onFile={onFile}
                      onSkills={onSkills}
                      onRemove={onClearCv}
                    />
                  </div>
                )}
              </>
            ) : general.length ? (
              <p>
                No hay requisitos técnicos que comparar.{' '}
                {profiles > 1
                  ? 'Ubica el puesto que te interesa y revisa si cumples lo que pide'
                  : 'Revisa si cumples el perfil'}
                : {generalLabels(general)}.
              </p>
            ) : (
              <p>No hay requisitos claros que comparar. Pregunta qué perfil buscan.</p>
            )}
          </section>

          <section id="destacar" aria-labelledby="destacar-title">
            <h2 id="destacar-title">Qué destacar</h2>
            <p>
              {cv && technical.length
                ? personalDemonstration(result, cv)
                : genericDemonstration(result)}
            </p>
            {cvTip && <p>{cvTip}</p>}
          </section>
        </div>

        <aside className="offer-side">
          <section id="postula" className="apply-card" aria-labelledby="postula-title">
            <h2 id="postula-title">{applyTitle}</h2>
            <p>
              {result.closed
                ? 'Usa esta para practicar y busca una convocatoria abierta en la web oficial de la empresa.'
                : alerts.length
                  ? 'Confirma en la web oficial que la empresa publicó esta oferta.'
                  : originalUrl
                    ? 'Cuando quieras, postula en la página original.'
                    : 'Pegaste esta oferta a mano. Postula desde la página donde la encontraste.'}
            </p>
            {originalUrl && (
              <a className="apply-link" href={originalUrl} target="_blank" rel="noreferrer">
                Ver oferta original <FiExternalLink aria-hidden="true" />
              </a>
            )}
          </section>
          {result.limitations.length > 0 && (
            <details className="limits">
              <summary>Alcance de esta lectura</summary>
              <ul>
                {result.limitations.map((limitation) => (
                  <li key={limitation}>{limitation}</li>
                ))}
              </ul>
            </details>
          )}
        </aside>
      </main>
    </div>
  )
}
