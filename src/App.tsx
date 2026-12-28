import { useEffect, useRef, useState, type FormEvent } from 'react'
import type { InterviewQuestion } from '../shared/interview.mjs'
import { Topbar } from './components'
import { HomeExample } from './HomeExample'
import { emptyAnswer, InterviewView, type Answer } from './InterviewView'
import {
  interviewFor,
  interviewForRole,
  linkProblem,
  looksLikeLink,
  maxOffers,
  normalizeOfferUrl,
  offerTitle,
  parseResult,
  roleProblem,
  type AnalysisResult,
  type AnalyzeRequest,
  type SavedOffer,
} from './lib/analysis'
import { CvReadError, profileFromSkills, readCvFile, toggleSkill, type CvProfile } from './lib/cv'
import { OfferView } from './OfferView'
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
  const canSubmit = !sourceWarning && !(isFull && (pasting || isLink))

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

  function openOffer({ id }: { id: number }) {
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
          : 'Escribe un puesto, por ejemplo practicante de marketing, o pega el enlace de una oferta.',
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
        onOpen={(id) => openOffer({ id })}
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
        go: () => openOffer({ id: offerView.offer }),
      },
    )

  if (result && offerView)
    return (
      <OfferView
        result={result}
        cv={cv}
        reading={cvReading}
        cvError={cvError}
        comments={comments}
        titleRef={routeTitle}
        action={
          <button
            className="ghost-action"
            type="button"
            onClick={offers.length > 1 ? () => setView('path') : readAnotherOffer}
          >
            {offers.length > 1 ? 'Volver a mi camino' : 'Agregar otra oferta'}
          </button>
        }
        onFile={addCvFile}
        onSkills={addSkills}
        onToggle={(name) => setCv((current) => toggleSkill(current, name))}
        onClearCv={() => setCv(null)}
        onPractice={() => practice(offerView.offer)}
      />
    )

  return (
    <div className="home">
      <div className="home-start">
        <header>
          <Topbar />
        </header>
        <main className="home-main">
          <h1>
            {offers.length
              ? 'Agrega otra oferta y compáralas.'
              : 'Llega a tu entrevista con la respuesta lista.'}
          </h1>
          <form className="home-form" noValidate onSubmit={submit}>
            <label htmlFor={sourceId}>
              {pasting ? 'Descripción de la oferta' : '¿A qué postulas?'}
            </label>
            {pasting ? (
              <textarea
                id={sourceId}
                ref={sourceField}
                rows={7}
                placeholder="Pega aquí el texto de la oferta."
                value={description}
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
                placeholder="Puesto o enlace de la oferta"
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
            {sourceWarning && (
              <p className="form-warning" id="source-warning" role="alert">
                {sourceWarning}
              </p>
            )}
            <button className="primary-action" disabled={!canSubmit} type="submit">
              {opensPractice ? 'Simular entrevista' : 'Revisar oferta'}
            </button>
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
          </form>
          <div className="home-note">
            {isFull ? (
              <p>Llegaste al máximo de {maxOffers} ofertas. Quita una para agregar otra.</p>
            ) : (
              <p>Con el enlace también ves si la oferta es confiable, qué piden y qué te falta.</p>
            )}
            <button className="text-action" type="button" onClick={switchSource}>
              {pasting ? 'Usar un puesto o un enlace' : '¿El enlace no abre? Pega el texto'}
            </button>
          </div>
        </main>
      </div>
      {offers.length ? (
        <section className="band home-side" aria-labelledby="home-offers">
          <h2 id="home-offers">
            {offers.length === 1 ? 'La vas a comparar con' : 'La vas a comparar con estas'}
          </h2>
          <ul className="home-offers">
            {offers.map(({ id, result: saved }) => (
              <li key={id}>{offerTitle(saved)}</li>
            ))}
          </ul>
          {cv && (
            <p>
              {cv.source === 'pdf'
                ? `Tu CV sigue en esta pestaña: ${cv.label}.`
                : 'Lo que marcaste sigue en esta pestaña.'}
            </p>
          )}
          <button
            className="ghost-action"
            type="button"
            onClick={() => (offers.length > 1 ? setView('path') : openOffer(offers[0]))}
          >
            {offers.length > 1 ? 'Ver mi camino' : 'Volver a la oferta'}
          </button>
        </section>
      ) : (
        <HomeExample comments={comments} />
      )}
    </div>
  )
}
