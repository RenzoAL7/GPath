import { useEffect, useRef, useState, type FormEvent } from 'react'
import { FiExternalLink } from 'react-icons/fi'
import type { InterviewQuestion } from '../shared/interview.mjs'
import { CvPicker, Topbar, Requirement, SkillChecks, Stop } from './components'
import { emptyAnswer, InterviewView, type Answer } from './InterviewView'
import {
  canPractice,
  cvSkill,
  evidenceFor,
  formatList,
  generalLabels,
  genericDemonstration,
  interviewFor,
  interviewForRole,
  linkProblem,
  looksLikeLink,
  maxOffers,
  normalizeOfferUrl,
  offerTitle,
  offerValue,
  parseResult,
  personalDemonstration,
  practicePitch,
  quickRead,
  roleProblem,
  safeExternalUrl,
  sampleQuestion,
  visibleOnCv,
  type AnalysisResult,
  type AnalyzeRequest,
  type SavedOffer,
} from './lib/analysis'
import { CvReadError, profileFromSkills, readCvFile, toggleSkill, type CvProfile } from './lib/cv'
import { PathView } from './PathView'

type View = 'home' | 'path' | { role: string } | { offer: number; practicing: boolean }

// A whole description pasted in the one-line field moves to the big one.
const longPaste = 160

export default function App() {
  const [target, setTarget] = useState('')
  const [description, setDescription] = useState('')
  const [pasting, setPasting] = useState(false)
  const [offers, setOffers] = useState<SavedOffer[]>([])
  const [view, setView] = useState<View>('home')
  const [lastRequest, setLastRequest] = useState<AnalyzeRequest | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [cv, setCv] = useState<CvProfile | null>(null)
  const [cvReading, setCvReading] = useState(false)
  const [cvError, setCvError] = useState('')
  const [openRequirement, setOpenRequirement] = useState<string | null>(null)
  const [answers, setAnswers] = useState<Record<string, Answer>>({})
  const [comments, setComments] = useState(false)
  const request = useRef<AbortController | null>(null)
  const nextOfferId = useRef(1)
  const routeTitle = useRef<HTMLHeadingElement | null>(null)
  const sourceField = useRef<(HTMLInputElement & HTMLTextAreaElement) | null>(null)
  const switchedSource = useRef(false)

  const offerView = typeof view === 'object' && 'offer' in view ? view : null
  const result = offers.find(({ id }) => id === offerView?.offer)?.result ?? null
  const practicing = typeof view === 'object' && ('role' in view || view.practicing)
  const isFull = offers.length >= maxOffers
  // Only the visible field counts. The other one keeps its text in case of a change of mind.
  const source = (pasting ? description : target).trim()
  const sourceId = pasting ? 'offer-description' : 'practice-target'
  const isLink = !pasting && looksLikeLink(source)
  // The button says what will open: the interview for a job, the reading for an offer.
  const opensPractice = !pasting && !isLink && (Boolean(source) || !offers.length)
  const sourceWarning = isLink ? linkProblem(source) : ''
  // A job title can always be practiced; only offers have a limit.
  const canSubmit = !cvReading && !sourceWarning && !(isFull && (pasting || isLink))

  useEffect(() => () => request.current?.abort(), [])

  useEffect(() => {
    if (view !== 'home') routeTitle.current?.focus()
  }, [view])

  // Asked on arrival and again before each practice, so the page only offers the model while it
  // is on and can say where the answers go.
  useEffect(() => {
    let current = true
    fetch('/api/interview', { headers: { Accept: 'application/json' } })
      .then((response) => (response.ok ? response.json() : null))
      .then((status: { comments?: unknown } | null) => {
        if (current) setComments(status?.comments === true)
      })
      .catch(() => {
        if (current) setComments(false)
      })
    return () => {
      current = false
    }
  }, [practicing])

  useEffect(() => {
    if (switchedSource.current) sourceField.current?.focus()
    switchedSource.current = false
  }, [pasting])

  function switchSource() {
    switchedSource.current = true
    setPasting((current) => !current)
    setLastRequest(null)
    setError('')
  }

  async function addCvFile(file: File) {
    setCvReading(true)
    setCvError('')
    try {
      setCv(await readCvFile(file))
    } catch (reason) {
      setCvError(
        reason instanceof CvReadError
          ? reason.message
          : 'No pudimos leer tu CV. Prueba con otro PDF o escribe tus habilidades.',
      )
    } finally {
      setCvReading(false)
    }
  }

  function addSkills(value: string) {
    setCvError('')
    try {
      setCv(profileFromSkills(value))
    } catch (reason) {
      setCvError(reason instanceof CvReadError ? reason.message : 'Revisa lo que escribiste.')
    }
  }

  async function analyze(input: AnalyzeRequest) {
    request.current?.abort()
    const controller = new AbortController()
    request.current = controller
    const startedAt = performance.now()
    setLastRequest(input)
    setLoading(true)
    setError('')
    const timeout = window.setTimeout(() => controller.abort(), 40_000)
    let payload: AnalysisResult | null = null
    let message = ''
    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        signal: controller.signal,
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(input),
      })
      if (!response.ok) {
        const problem = (await response.json().catch(() => null)) as { error?: unknown } | null
        throw new Error(
          typeof problem?.error === 'string'
            ? problem.error
            : 'No pudimos analizar la oferta. Vuelve a intentarlo.',
        )
      }
      payload = parseResult(await response.json())
    } catch (reason) {
      message =
        reason instanceof Error && reason.message && reason.name !== 'AbortError'
          ? reason.message
          : 'La lectura tardó demasiado. Comprueba el enlace o pega la descripción y vuelve a intentarlo.'
    } finally {
      window.clearTimeout(timeout)
    }
    const remaining = 900 - (performance.now() - startedAt)
    if (remaining > 0) await new Promise((resolve) => window.setTimeout(resolve, remaining))
    if (request.current !== controller) return
    if (payload) saveOffer(payload)
    else setError(message)
    setLoading(false)
  }

  /** The first offer opens its own route. From the second one, they are compared. */
  function saveOffer(result: AnalysisResult) {
    const { originalUrl } = result.input
    const others = offers.filter(
      (offer) => !originalUrl || offer.result.input.originalUrl !== originalUrl,
    )
    const saved = { id: nextOfferId.current++, result }
    setOffers([...others, saved])
    clearForm()
    if (others.length) setView('path')
    else openOffer(saved)
  }

  function openOffer({ id, result }: SavedOffer) {
    const { technical, general } = result.requirements
    setOpenRequirement(technical[0] ?? general[0]?.name ?? null)
    setView({ offer: id, practicing: false })
  }

  function practice(id: number) {
    setView({ offer: id, practicing: true })
  }

  function removeOffer(id: number) {
    const remaining = offers.filter((offer) => offer.id !== id)
    setOffers(remaining)
    if (!remaining.length) setView('home')
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!source) {
      setLastRequest(null)
      setError(
        pasting
          ? 'Pega el texto de la oferta.'
          : 'Escribe un puesto, por ejemplo cajero, o pega el enlace de una oferta.',
      )
      sourceField.current?.focus()
      return
    }
    if (!pasting && !isLink) {
      const problem = roleProblem(source)
      setLastRequest(null)
      setError(problem)
      if (problem) sourceField.current?.focus()
      else setView({ role: source.charAt(0).toLocaleUpperCase('es') + source.slice(1) })
      return
    }
    const common = {
      // The CV is compared in this tab, so its skills are never sent.
      targetRole: 'other' as const,
      profile: { level: 'junior' as const, skills: [] },
    }
    void analyze(
      pasting ? { ...common, description: source } : { ...common, url: normalizeOfferUrl(source) },
    )
  }

  function clearForm() {
    setTarget('')
    setDescription('')
    setPasting(false)
    setLastRequest(null)
    setError('')
  }

  function readAnotherOffer() {
    request.current?.abort()
    clearForm()
    setView('home')
  }

  if (loading)
    return (
      <div className="loading-screen">
        <section className="loading" aria-label="Progreso del análisis">
          <h1 role="status" aria-live="polite">
            Estamos armando tu ruta
          </h1>
          <ol>
            {cv && (
              <li className="done">
                <span aria-hidden="true">✓</span>Tu CV está listo en esta pestaña
              </li>
            )}
            <li className="current">
              <span aria-hidden="true" />
              Leyendo la oferta y buscando señales de estafa
            </li>
          </ol>
          <p>Puede tardar hasta un minuto si la oferta es larga.</p>
        </section>
      </div>
    )

  if (view === 'path')
    return (
      <PathView
        offers={offers}
        cv={cv}
        reading={cvReading}
        cvError={cvError}
        titleRef={routeTitle}
        onFile={addCvFile}
        onSkills={addSkills}
        onToggle={(name) => setCv((current) => toggleSkill(current, name))}
        onClearCv={() => setCv(null)}
        onOpen={(id) => {
          const offer = offers.find((item) => item.id === id)
          if (offer) openOffer(offer)
        }}
        onPractice={practice}
        onRemove={removeOffer}
        onAdd={readAnotherOffer}
      />
    )

  function renderPractice(
    key: string,
    title: string,
    rounds: InterviewQuestion[][],
    back: { label: string; go: () => void },
  ) {
    return (
      <InterviewView
        title={title}
        rounds={rounds}
        answers={Object.fromEntries(
          Object.entries(answers)
            .filter(([id]) => id.startsWith(key))
            .map(([id, answer]) => [id.slice(key.length), answer]),
        )}
        comments={comments}
        titleRef={routeTitle}
        backLabel={back.label}
        onAnswer={(id, change) =>
          setAnswers((all) => ({
            ...all,
            [key + id]: { ...(all[key + id] ?? emptyAnswer), ...change },
          }))
        }
        onBack={back.go}
      />
    )
  }

  if (typeof view === 'object' && 'role' in view)
    return renderPractice(
      `role:${view.role.toLocaleLowerCase('es')}:`,
      view.role,
      interviewForRole(view.role),
      { label: 'Probar otro puesto', go: readAnotherOffer },
    )

  if (result && offerView?.practicing)
    return renderPractice(
      `offer:${offerView.offer}:`,
      offerTitle(result),
      interviewFor(result, cv),
      {
        label: 'Volver a la oferta',
        go: () => openOffer({ id: offerView.offer, result }),
      },
    )

  if (result && offerView) {
    const facts = [
      result.requirements.level,
      result.requirements.location,
      result.requirements.workMode,
      result.requirements.salary,
    ].filter(Boolean)
    const alerts = result.alerts ?? []
    const { technical, preferred, general } = result.requirements
    const ownedTechnical = technical.filter((name) => cvSkill(name, cv)).length
    const missingTechnical = technical.filter((name) => !cvSkill(name, cv))
    const missingPreferred = preferred.filter((name) => !cvSkill(name, cv))
    const originalUrl =
      result.input.type === 'url' ? safeExternalUrl(result.input.originalUrl) : null
    const rows = [
      ...technical.map((name) => ({ name, kind: 'Técnico' })),
      ...preferred.map((name) => ({ name, kind: 'Deseable' })),
    ]
    const toggleRequirement = (name: string) =>
      setOpenRequirement((current) => (current === name ? null : name))
    const profiles = general.filter(({ kind }) => kind === 'study').length
    const cvTip = visibleOnCv(general)

    return (
      <div className="page">
        <section className="band route-band">
          <div className="band-inner">
            <Topbar>
              {offers.length > 1 ? (
                <button className="ghost-action" type="button" onClick={() => setView('path')}>
                  Volver a mi camino
                </button>
              ) : (
                <button className="ghost-action" type="button" onClick={readAnotherOffer}>
                  Agregar otra oferta
                </button>
              )}
            </Topbar>
            <div className="route-title">
              <h1 ref={routeTitle} tabIndex={-1}>
                {offerTitle(result)}
              </h1>
              {facts.length > 0 && <p>{facts.join(' · ')}</p>}
            </div>
            {result.closed && (
              <div className="closed-notice">
                <p>
                  <strong>Ya no recibe postulaciones.</strong> La página dice: «{result.closed.text}
                  »
                </p>
              </div>
            )}
            {canPractice(result) && (
              <section className="practice-panel" aria-label="Simular la entrevista">
                <div>
                  <p>Te podrían preguntar</p>
                  <h2>{sampleQuestion(interviewFor(result, cv))}</h2>
                  <p>{practicePitch(comments)}</p>
                </div>
                <button
                  className="primary-action"
                  type="button"
                  onClick={() => practice(offerView.offer)}
                >
                  Simular entrevista
                </button>
              </section>
            )}
            {cv && (
              <div className="cv-strip">
                <span>
                  Comparado con <strong>{cv.label}</strong>. Se borra al cerrar o recargar esta
                  pestaña.
                </span>
                <button className="text-action" type="button" onClick={() => setCv(null)}>
                  {cv.source === 'pdf' ? 'Borrar mi CV ahora' : 'Borrar lo que marqué'}
                </button>
              </div>
            )}
          </div>
        </section>

        <main className="route">
          <ol className="stops">
            <Stop id="stop-1" number={1} title="¿Es confiable?">
              {alerts.length ? (
                <div className="alerts">
                  <p className="alerts-title">
                    Encontramos {alerts.length} {alerts.length === 1 ? 'señal' : 'señales'} de
                    posible estafa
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
            </Stop>

            <Stop
              id="stop-2"
              number={2}
              title="Lo que piden"
              aside={
                cv && technical.length
                  ? `Tienes ${ownedTechnical} de ${technical.length} técnicos`
                  : undefined
              }
            >
              {rows.length || general.length ? (
                <ul className="requirements">
                  {general.map(({ name, label, preferred: optional, text }) => (
                    <Requirement
                      key={`${label}-${name}`}
                      name={name}
                      kind={optional ? `${label}, deseable` : label}
                      quote={text}
                      cv={null}
                      open={openRequirement === name}
                      onToggle={() => toggleRequirement(name)}
                    />
                  ))}
                  {rows.map(({ name, kind }) => (
                    <Requirement
                      key={name}
                      name={name}
                      kind={kind}
                      quote={evidenceFor(name, result.evidence)}
                      cv={cv}
                      open={openRequirement === name}
                      onToggle={() => toggleRequirement(name)}
                    />
                  ))}
                </ul>
              ) : (
                <p>No identificamos requisitos claros en el texto.</p>
              )}
              {profiles > 1 && (
                <p className="note">
                  Aquí aparece más de un perfil, quizá porque la página reúne varios puestos. Abre
                  cada cita para ver a cuál corresponde.
                </p>
              )}
              {cv && general.length > 0 && (
                <p className="note">
                  Solo comparamos lo técnico. Lo demás revísalo tú: {generalLabels(general)}.
                </p>
              )}
            </Stop>

            <Stop id="stop-3" number={3} title="Lo que te falta">
              {rows.length > 0 && cv?.source !== 'pdf' && (
                <SkillChecks
                  legend={cv ? 'Lo que marcaste' : '¿Sin CV a la mano? Marca lo que ya manejas'}
                  skills={rows.map(({ name }) => name)}
                  cv={cv}
                  onToggle={(name) => setCv((current) => toggleSkill(current, name))}
                />
              )}
              {!rows.length ? (
                profiles > 1 ? (
                  <p>
                    No hay requisitos técnicos que comparar. Ubica el puesto que te interesa y
                    revisa si cumples lo que pide: {generalLabels(general)}.
                  </p>
                ) : general.length ? (
                  <>
                    <p>No hay requisitos técnicos que comparar. Revisa si cumples el perfil:</p>
                    <ul className="plain-list">
                      {general.map(({ name, label, preferred: optional }) => (
                        <li key={`${label}-${name}`}>
                          <strong>{name}</strong> ({label.toLocaleLowerCase('es')}
                          {optional && ', deseable'})
                        </li>
                      ))}
                    </ul>
                  </>
                ) : (
                  <p>No hay requisitos claros que comparar. Pregunta qué perfil buscan.</p>
                )
              ) : cv ? (
                missingTechnical.length || missingPreferred.length ? (
                  <ul className="plain-list">
                    {missingTechnical.length > 0 && (
                      <li>
                        <strong>{formatList(missingTechnical)}</strong>{' '}
                        {missingTechnical.length === 1
                          ? 'es requisito y no lo encontramos en lo que compartiste. Si lo manejas, agrégalo a tu CV; si no, pregunta cuánto se usa en el puesto.'
                          : 'son requisitos y no los encontramos en lo que compartiste. Si manejas alguno, agrégalo a tu CV; si no, pregunta cuánto se usan en el puesto.'}
                      </li>
                    )}
                    {missingPreferred.length > 0 && (
                      <li>
                        <strong>{formatList(missingPreferred)}</strong>{' '}
                        {missingPreferred.length === 1
                          ? 'es deseable. Pregunta si se aprende en el puesto.'
                          : 'son deseables. Pregunta si se aprenden en el puesto.'}
                      </li>
                    )}
                  </ul>
                ) : (
                  <p>
                    {general.length
                      ? `Cubres lo técnico que detectamos. Te queda revisar ${generalLabels(general)}.`
                      : 'Cubres todo lo que detectamos en la oferta.'}
                  </p>
                )
              ) : (
                <div className="route-cv">
                  <p>
                    Agrega tu CV y te mostramos qué requisitos ya cumples. Se queda en tu navegador.
                  </p>
                  <CvPicker
                    id="route-cv"
                    cv={cv}
                    reading={cvReading}
                    error={cvError}
                    onFile={addCvFile}
                    onSkills={addSkills}
                    onRemove={() => setCv(null)}
                  />
                </div>
              )}
            </Stop>

            <Stop id="stop-4" number={4} title="Qué destacar">
              <p>
                {cv && technical.length
                  ? personalDemonstration(result, cv)
                  : genericDemonstration(result)}
              </p>
              {cvTip && <p>{cvTip}</p>}
              {canPractice(result) && (
                <button
                  className="ghost-action"
                  type="button"
                  onClick={() => practice(offerView.offer)}
                >
                  Practicar cómo contarlo
                </button>
              )}
            </Stop>

            <Stop
              id="stop-5"
              number={5}
              title={result.closed ? 'Busca una vigente' : 'Postula'}
              last
            >
              {result.closed && (
                <p>
                  Esta ya cerró. Úsala para practicar y busca una convocatoria abierta en la web
                  oficial de la empresa.
                </p>
              )}
              {originalUrl ? (
                <a className="primary-link" href={originalUrl} target="_blank" rel="noreferrer">
                  Ver oferta original <FiExternalLink aria-hidden="true" />
                </a>
              ) : (
                !result.closed && (
                  <p>Pegaste esta oferta a mano. Postula desde la página donde la encontraste.</p>
                )
              )}
            </Stop>
          </ol>

          <aside className="route-aside">
            <section>
              <h2>La lectura rápida</h2>
              <p>{quickRead(result)}</p>
            </section>
            <section>
              <h2>Qué te aporta</h2>
              <p>{offerValue(result)}</p>
            </section>
            <section>
              <h2>Tus datos</h2>
              <p>
                No necesitas cuenta. Tu CV se lee en esta pestaña y no se envía a nuestro servidor.
              </p>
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

  return (
    <div className="page">
      <div className="band-inner home">
        <Topbar />
        <main className="home-main">
          <div className="home-title">
            <h1>
              {offers.length
                ? 'Pega otra oferta y compáralas.'
                : 'Simula tu entrevista y mejora cada respuesta.'}
            </h1>
            {!offers.length && <p>{practicePitch(comments)}</p>}
          </div>
          {offers.length > 0 && (
            <div className="cv-strip">
              <span>
                Ya tienes{' '}
                <strong>{formatList(offers.map((offer) => offerTitle(offer.result)))}</strong>
                {isFull && `. Llegaste al máximo de ${maxOffers}: quita una para agregar otra`}.
              </span>
              <button
                className="text-action"
                type="button"
                onClick={() => (offers.length > 1 ? setView('path') : openOffer(offers[0]))}
              >
                {offers.length > 1 ? 'Ver mi camino' : 'Volver a la oferta'}
              </button>
            </div>
          )}
          <form className="home-form" noValidate onSubmit={submit}>
            <div className="field">
              <label htmlFor={sourceId}>
                {pasting ? 'Descripción de la oferta' : 'Puesto o enlace de la oferta'}
              </label>
              <div className={pasting ? 'offer-source pasting' : 'offer-source'}>
                {pasting ? (
                  <textarea
                    id={sourceId}
                    ref={sourceField}
                    rows={7}
                    placeholder="Pega aquí el texto de la oferta."
                    value={description}
                    aria-describedby={sourceWarning ? 'source-warning' : undefined}
                    aria-invalid={Boolean(sourceWarning)}
                    onChange={(event) => {
                      setDescription(event.target.value)
                      setError('')
                    }}
                  />
                ) : (
                  <input
                    id={sourceId}
                    ref={sourceField}
                    type="text"
                    autoCapitalize="none"
                    placeholder="Ej.: cajero, o un enlace de LinkedIn"
                    value={target}
                    aria-describedby={sourceWarning ? 'source-warning' : undefined}
                    aria-invalid={Boolean(sourceWarning)}
                    onPaste={(event) => {
                      const text = event.clipboardData.getData('text').trim()
                      if (text.length < longPaste || looksLikeLink(text)) return
                      event.preventDefault()
                      switchSource()
                      setDescription(text)
                    }}
                    onChange={(event) => {
                      setTarget(event.target.value)
                      setError('')
                    }}
                  />
                )}
                <button className="primary-action" disabled={!canSubmit} type="submit">
                  {opensPractice ? 'Simular entrevista' : 'Revisar oferta'}
                </button>
              </div>
              {sourceWarning && (
                <p className="form-warning" id="source-warning" role="alert">
                  {sourceWarning}
                </p>
              )}
              {error && (
                <div className="form-error" role="alert">
                  <p>{error}</p>
                  {lastRequest && (
                    <button
                      className="ghost-action"
                      type="button"
                      onClick={() => void analyze(lastRequest)}
                    >
                      Reintentar lectura
                    </button>
                  )}
                </div>
              )}
              {!offers.length && (
                <p className="note">
                  Con una oferta también ves si es confiable, qué piden y qué te falta.
                </p>
              )}
              <button className="text-action" type="button" onClick={switchSource}>
                {pasting
                  ? 'Usar un puesto o un enlace'
                  : '¿El enlace no abre? Pega la descripción.'}
              </button>
            </div>

            <div className="field">
              <span className="field-title">
                Tu CV <small>(opcional, para compararlo con la oferta)</small>
              </span>
              <CvPicker
                id="home-cv"
                brief
                cv={cv}
                reading={cvReading}
                error={cvError}
                onFile={addCvFile}
                onSkills={addSkills}
                onRemove={() => setCv(null)}
              />
              <p className="field-note">Se lee en tu navegador y no se envía a nuestro servidor.</p>
            </div>
          </form>
        </main>
      </div>
    </div>
  )
}
