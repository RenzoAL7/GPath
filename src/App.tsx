import { useEffect, useRef, useState, type FormEvent } from 'react'
import { FiExternalLink } from 'react-icons/fi'
import { CvPicker, Logo, Requirement, SkillChecks, Stop } from './components'
import {
  cvSkill,
  evidenceFor,
  formatList,
  genericDemonstration,
  maxOffers,
  normalizeOfferUrl,
  offerTitle,
  offerValue,
  parseResult,
  personalDemonstration,
  quickRead,
  safeExternalUrl,
  sourceValidation,
  type AnalysisResult,
  type AnalyzeRequest,
  type SavedOffer,
} from './lib/analysis'
import { CvReadError, profileFromSkills, readCvFile, toggleSkill, type CvProfile } from './lib/cv'
import { demoCv, demoOffers } from './lib/demo'
import { PathView } from './PathView'

type View = 'home' | 'path' | { offer: number }

export default function App() {
  const [url, setUrl] = useState('')
  const [description, setDescription] = useState('')
  const [showManualDescription, setShowManualDescription] = useState(false)
  const [offers, setOffers] = useState<SavedOffer[]>([])
  const [view, setView] = useState<View>('home')
  const [demo, setDemo] = useState(false)
  const [lastRequest, setLastRequest] = useState<AnalyzeRequest | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [cv, setCv] = useState<CvProfile | null>(null)
  const [cvReading, setCvReading] = useState(false)
  const [cvError, setCvError] = useState('')
  const [openRequirement, setOpenRequirement] = useState<string | null>(null)
  const request = useRef<AbortController | null>(null)
  const nextOfferId = useRef(1)
  const ownCv = useRef<CvProfile | null>(null)
  const routeTitle = useRef<HTMLHeadingElement | null>(null)

  const shownOffers = demo ? demoOffers : offers
  const result =
    typeof view === 'object'
      ? (shownOffers.find(({ id }) => id === view.offer)?.result ?? null)
      : null
  const isFull = offers.length >= maxOffers
  const validation = sourceValidation(url, description)
  const canSubmit = !loading && !cvReading && !validation && !isFull
  const hasUrl = Boolean(url.trim())
  const hasDescription = Boolean(description.trim())
  const sourceWarning = (hasUrl || hasDescription) && validation ? validation : ''

  useEffect(() => () => request.current?.abort(), [])

  useEffect(() => {
    if (view !== 'home') routeTitle.current?.focus()
  }, [view])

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
    setOpenRequirement(result.requirements.technical[0] ?? null)
    setView({ offer: id })
  }

  function removeOffer(id: number) {
    const remaining = offers.filter((offer) => offer.id !== id)
    setOffers(remaining)
    if (!remaining.length) setView('home')
  }

  function startDemo() {
    ownCv.current = cv
    setCv(demoCv)
    setCvError('')
    setDemo(true)
    setView('path')
  }

  function exitDemo() {
    setCv(ownCv.current)
    setDemo(false)
    setView('home')
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (validation) return setError(validation)
    const common = {
      // The CV is compared in this tab, so its skills are never sent.
      targetRole: 'other' as const,
      profile: { level: 'junior' as const, skills: [] },
    }
    void analyze(
      hasUrl
        ? { ...common, url: normalizeOfferUrl(url.trim()) }
        : { ...common, description: description.trim() },
    )
  }

  function clearForm() {
    setUrl('')
    setDescription('')
    setShowManualDescription(false)
    setLastRequest(null)
    setError('')
  }

  function readAnotherOffer() {
    request.current?.abort()
    clearForm()
    setView('home')
  }

  function updateSource(kind: 'url' | 'description', value: string) {
    if (kind === 'url') {
      setUrl(value)
      if (value.trim()) setDescription('')
    } else {
      setDescription(value)
      if (value.trim()) setUrl('')
    }
    setError('')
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
        offers={shownOffers}
        cv={cv}
        demo={demo}
        reading={cvReading}
        cvError={cvError}
        titleRef={routeTitle}
        onFile={addCvFile}
        onSkills={addSkills}
        onToggle={(name) => setCv((current) => toggleSkill(current, name))}
        onClearCv={() => setCv(null)}
        onOpen={(id) => {
          const offer = shownOffers.find((item) => item.id === id)
          if (offer) openOffer(offer)
        }}
        onRemove={removeOffer}
        onAdd={readAnotherOffer}
        onExitDemo={exitDemo}
      />
    )

  if (result) {
    const facts = [
      result.requirements.level,
      result.requirements.location,
      result.requirements.workMode,
      result.requirements.salary,
    ].filter(Boolean)
    const alerts = result.alerts ?? []
    const { technical, preferred } = result.requirements
    const ownedTechnical = technical.filter((name) => cvSkill(name, cv)).length
    const missingTechnical = technical.filter((name) => !cvSkill(name, cv))
    const missingPreferred = preferred.filter((name) => !cvSkill(name, cv))
    const originalUrl =
      result.input.type === 'url' ? safeExternalUrl(result.input.originalUrl) : null
    const rows = [
      ...technical.map((name) => ({ name, kind: 'Técnico' })),
      ...preferred.map((name) => ({ name, kind: 'Deseable' })),
    ]

    return (
      <div className="page">
        <section className="band route-band">
          <div className="band-inner">
            <header className="topbar">
              <Logo />
              {shownOffers.length > 1 ? (
                <button className="ghost-action" type="button" onClick={() => setView('path')}>
                  {demo ? 'Volver al ejemplo' : 'Volver a mi camino'}
                </button>
              ) : (
                <button className="ghost-action" type="button" onClick={readAnotherOffer}>
                  Agregar otra oferta
                </button>
              )}
            </header>
            <div className="route-title">
              <h1 ref={routeTitle} tabIndex={-1}>
                {offerTitle(result)}
              </h1>
              {facts.length > 0 && <p>{facts.join(' · ')}</p>}
            </div>
            {cv && (
              <div className="cv-strip">
                <span>
                  Comparado con <strong>{cv.label}</strong>.{' '}
                  {demo
                    ? 'Ana y sus ofertas son inventadas.'
                    : 'Se borra al cerrar o recargar esta pestaña.'}
                </span>
                {!demo && (
                  <button className="text-action" type="button" onClick={() => setCv(null)}>
                    {cv.source === 'pdf' ? 'Borrar mi CV ahora' : 'Borrar lo que marqué'}
                  </button>
                )}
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
              {rows.length ? (
                <ul className="requirements">
                  {rows.map(({ name, kind }) => (
                    <Requirement
                      key={name}
                      name={name}
                      kind={kind}
                      quote={evidenceFor(name, result.evidence)}
                      cv={cv}
                      open={openRequirement === name}
                      onToggle={() =>
                        setOpenRequirement((current) => (current === name ? null : name))
                      }
                    />
                  ))}
                </ul>
              ) : (
                <p>No identificamos requisitos técnicos claros en el texto.</p>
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
              {cv ? (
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
                  <p>Cubres todo lo que detectamos en la oferta.</p>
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
              <p>{cv ? personalDemonstration(result, cv) : genericDemonstration(result)}</p>
            </Stop>

            <Stop id="stop-5" number={5} title="Postula" last>
              {originalUrl ? (
                <a className="primary-link" href={originalUrl} target="_blank" rel="noreferrer">
                  Ver oferta original <FiExternalLink aria-hidden="true" />
                </a>
              ) : (
                <p>Pegaste esta oferta a mano. Postula desde la página donde la encontraste.</p>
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
      <section className="band">
        <div className="band-inner home">
          <header className="topbar">
            <Logo />
            <span className="brand-product">Ruta para postular</span>
          </header>
          <h1>
            {offers.length ? 'Pega otra oferta y compáralas.' : '¿Vas a postular? Pega la oferta.'}
          </h1>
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
          <form className="home-form" onSubmit={submit}>
            <div className="field">
              <label htmlFor="offer-url">Enlace de la oferta</label>
              <input
                id="offer-url"
                type="url"
                inputMode="url"
                placeholder="https://empresa.com/carreras/..."
                value={url}
                disabled={hasDescription}
                aria-describedby={sourceWarning ? 'source-warning' : undefined}
                aria-invalid={Boolean(sourceWarning)}
                onChange={(event) => updateSource('url', event.target.value)}
              />
              <button
                className="text-action"
                type="button"
                onClick={() => setShowManualDescription((visible) => !visible)}
              >
                {showManualDescription ? 'Ocultar descripción' : '¿No abre? Pega la descripción.'}
              </button>
              {showManualDescription && (
                <>
                  <label htmlFor="offer-description">Descripción de la oferta</label>
                  <textarea
                    id="offer-description"
                    rows={7}
                    placeholder="Pega aquí el texto de la vacante tal como lo encontraste."
                    value={description}
                    disabled={hasUrl}
                    aria-describedby={sourceWarning ? 'source-warning' : undefined}
                    aria-invalid={Boolean(sourceWarning)}
                    onChange={(event) => updateSource('description', event.target.value)}
                  />
                </>
              )}
              {sourceWarning && (
                <p className="form-warning" id="source-warning" role="alert">
                  {sourceWarning}
                </p>
              )}
            </div>

            <div className="field">
              <span className="field-title">
                Tu CV <small>(opcional, para ver lo que te falta)</small>
              </span>
              <CvPicker
                id="home-cv"
                cv={cv}
                reading={cvReading}
                error={cvError}
                onFile={addCvFile}
                onSkills={addSkills}
                onRemove={() => setCv(null)}
              />
              <p className="field-note">
                Se lee en tu navegador y no se envía a nuestro servidor. Se borra al cerrar o
                recargar esta pestaña. PDF de hasta 2 MB.
              </p>
              <p className="field-note">
                ¿No lo tienes a la mano? Sigue sin él: luego marcas lo que ya manejas.
              </p>
            </div>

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

            <div className="form-actions">
              <button className="primary-action" disabled={!canSubmit} type="submit">
                Ver mi ruta
              </button>
              {!offers.length && (
                <button className="ghost-action" type="button" onClick={startDemo}>
                  Ver un ejemplo
                </button>
              )}
            </div>
          </form>
        </div>
      </section>

      <main className="preview">
        <h2>Tu ruta tendrá cinco paradas</h2>
        <ol>
          <li>¿Es confiable?</li>
          <li>Lo que piden</li>
          <li>Lo que te falta</li>
          <li>Qué destacar</li>
          <li>Postula</li>
        </ol>
        <p>
          Con dos ofertas o más, hasta {maxOffers}, también verás qué habilidad te conviene aprender
          primero.
        </p>
      </main>
    </div>
  )
}
