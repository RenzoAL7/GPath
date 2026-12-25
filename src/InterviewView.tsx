import { useEffect, useRef, useState, type Ref } from 'react'
import { levels, type InterviewQuestion } from '../shared/interview.mjs'
import { compareAttempts, sameAnswer } from '../shared/progress.mjs'
import { Topbar } from './components'
import { formatList } from './lib/analysis'

type Review =
  /** `ahead` counts the answers other people sent first. */
  | { state: 'reading'; ahead: number }
  | { state: 'ready'; comment: string; followUp: string }
  | { state: 'busy' }
  | { state: 'failed' }

/** Both attempts at one question. They only live in this tab. */
export type Answer = {
  text: string
  /** The first attempt, once it was reviewed. It may be empty. */
  first: string | null
  second: string
  compared: boolean
  review: Review | null
}

export const emptyAnswer: Answer = {
  text: '',
  first: null,
  second: '',
  compared: false,
  review: null,
}

const lowerFirst = (value: string) => value.charAt(0).toLocaleLowerCase('es') + value.slice(1)

/** "Un ejemplo tuyo y un dato" */
function signalList(signals: { label: string }[]) {
  return formatList(signals.map(({ label }, index) => (index ? lowerFirst(label) : label)))
}

/** Questions about facts have no signs to look for, so a second attempt is enough. */
function hasImproved({ kind }: InterviewQuestion, { first, second, compared }: Answer) {
  return (
    compared && (kind === 'fact' || compareAttempts(kind, first ?? '', second).gained.length > 0)
  )
}

const maxAnswer = 1500
const reviewTimeout = 80_000

function waitText(ahead: number) {
  if (!ahead)
    return 'Está leyendo tu respuesta. Suele tardar menos de medio minuto; puedes ir mejorándola.'
  const others = ahead === 1 ? '1 persona envió' : `${ahead} personas enviaron`
  return `${others} su respuesta antes que tú, así que puede tardar cerca de un minuto. Puedes ir mejorándola.`
}

/** How many answers the model has to read first. Zero when the server cannot tell. */
async function askForLine(signal: AbortSignal) {
  try {
    const response = await fetch('/api/interview', {
      signal,
      headers: { Accept: 'application/json' },
    })
    const { ahead } = (await response.json()) as { ahead?: unknown }
    return typeof ahead === 'number' && ahead > 0 ? ahead : 0
  } catch {
    return 0
  }
}

/** The server only answers when its model is on; without it the written points remain. */
async function askForReview(body: object, signal: AbortSignal): Promise<Review> {
  try {
    const response = await fetch('/api/interview/review', {
      method: 'POST',
      signal,
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(body),
    })
    const review = (await response.json()) as {
      comment?: unknown
      followUp?: unknown
      busy?: unknown
    }
    if (review.busy === true) return { state: 'busy' }
    return response.ok && typeof review.comment === 'string' && typeof review.followUp === 'string'
      ? { state: 'ready', comment: review.comment, followUp: review.followUp }
      : { state: 'failed' }
  } catch {
    return { state: 'failed' }
  }
}

export function InterviewView({
  title,
  rounds,
  answers,
  comments,
  titleRef,
  backLabel,
  onAnswer,
  onBack,
}: {
  title: string
  rounds: InterviewQuestion[][]
  answers: Record<string, Answer>
  /** Whether a model on our server can comment on the answers. */
  comments: boolean
  titleRef: Ref<HTMLHeadingElement>
  backLabel: string
  onAnswer: (id: string, change: Partial<Answer>) => void
  onBack: () => void
}) {
  const [round, setRound] = useState(0)
  const [step, setStep] = useState(0)
  const [fromSummary, setFromSummary] = useState(false)
  const [unchanged, setUnchanged] = useState(false)
  const heading = useRef<HTMLHeadingElement | null>(null)
  const result = useRef<HTMLHeadingElement | null>(null)
  const retry = useRef<HTMLTextAreaElement | null>(null)
  const moved = useRef(false)
  const reading = useRef<AbortController | null>(null)

  const questions = rounds[round]
  const question = questions[step] as InterviewQuestion | undefined
  const answerOf = (id: string) => answers[id] ?? emptyAnswer

  // The first render keeps the focus on the page title, like every other screen.
  useEffect(() => {
    if (moved.current) heading.current?.focus()
  }, [round, step])

  useEffect(() => () => reading.current?.abort(), [])

  function goTo(nextStep: number, nextRound = round) {
    // Nobody is waiting for the previous comment anymore, so the model is freed.
    reading.current?.abort()
    moved.current = true
    setUnchanged(false)
    setRound(nextRound)
    setStep(nextStep)
  }

  function next() {
    goTo(fromSummary ? questions.length : step + 1)
    setFromSummary(false)
  }

  const focusResult = () => window.requestAnimationFrame(() => result.current?.focus())

  function reviewFirst(current: InterviewQuestion, text: string) {
    const first = text.trim()
    const asks = comments && first.length > 0
    onAnswer(current.id, {
      first,
      second: first,
      review: asks ? { state: 'reading', ahead: 0 } : null,
    })
    focusResult()
    if (!asks) return
    const controller = new AbortController()
    reading.current = controller
    const timeout = window.setTimeout(() => controller.abort(), reviewTimeout)
    const { signal } = controller
    void askForLine(signal)
      .then((ahead) => {
        if (ahead) onAnswer(current.id, { review: { state: 'reading', ahead } })
        return askForReview(
          {
            role: title.slice(0, 120),
            question: current.sent ?? current.question,
            quote: current.quote,
            points: current.points,
            answer: first,
          },
          signal,
        )
      })
      .then((review) => {
        window.clearTimeout(timeout)
        onAnswer(current.id, { review })
      })
  }

  function compare(current: InterviewQuestion, { first, second }: Answer) {
    if (!second.trim() || sameAnswer(first ?? '', second)) {
      setUnchanged(true)
      retry.current?.focus()
      return
    }
    setUnchanged(false)
    onAnswer(current.id, { second: second.trim(), compared: true })
    focusResult()
  }

  const nextLabel = fromSummary
    ? 'Volver a mi camino'
    : step === questions.length - 1
      ? 'Ver mi camino'
      : 'Siguiente pregunta'

  function renderFirst(current: InterviewQuestion, answer: Answer) {
    return (
      <>
        <div className="interview-answer">
          <label htmlFor="interview-answer">Tu respuesta</label>
          <textarea
            id="interview-answer"
            key={current.id}
            rows={5}
            maxLength={maxAnswer}
            aria-describedby="interview-answer-note"
            value={answer.text}
            onChange={(event) => onAnswer(current.id, { text: event.target.value })}
          />
          <p className="note" id="interview-answer-note">
            {comments
              ? 'La lee una IA en nuestro servidor, solo para comentarla. No se guarda.'
              : 'No sale de esta pestaña.'}
          </p>
        </div>
        <button
          className="primary-link"
          type="button"
          onClick={() => reviewFirst(current, answer.text)}
        >
          {!answer.text.trim()
            ? 'No sé qué responder'
            : comments
              ? 'Enviar a la IA'
              : 'Revisar mi respuesta'}
        </button>
      </>
    )
  }

  function renderSecond(current: InterviewQuestion, answer: Answer) {
    const { first, review } = answer
    return (
      <>
        <div className="interview-review">
          {review && (
            <div className="coach">
              <h3 ref={result} tabIndex={-1}>
                Comentario de la IA
              </h3>
              <div role="status">
                {review.state === 'reading' && (
                  <p className="reading">
                    <span aria-hidden="true" />
                    {waitText(review.ahead)}
                  </p>
                )}
                {review.state === 'ready' && (
                  <>
                    <p>{review.comment}</p>
                    <p>
                      <strong>Te repregunta:</strong> {review.followUp}
                    </p>
                    <p className="note">Lo escribió una IA y puede equivocarse.</p>
                  </>
                )}
                {review.state === 'busy' && (
                  <p>
                    Hay varias personas antes que tú, así que esta vez no la comentamos. Guíate por
                    la lista.
                  </p>
                )}
                {review.state === 'failed' && (
                  <p>Esta vez no pudimos comentarla. Guíate por la lista.</p>
                )}
              </div>
            </div>
          )}
          <h3 ref={review ? undefined : result} tabIndex={-1}>
            Una buena respuesta incluye
          </h3>
          <ul>
            {current.points.map((point) => (
              <li key={point}>{point}</li>
            ))}
          </ul>
          <p>
            <strong>Evita:</strong> {current.avoid}
          </p>
        </div>
        <div className="interview-answer">
          <label htmlFor="interview-retry">
            {first ? 'Mejórala con lo que faltó' : 'Ahora inténtalo tú'}
          </label>
          <textarea
            id="interview-retry"
            ref={retry}
            rows={6}
            maxLength={maxAnswer}
            aria-describedby={unchanged ? 'interview-unchanged' : undefined}
            aria-invalid={unchanged}
            value={answer.second}
            onChange={(event) => {
              setUnchanged(false)
              onAnswer(current.id, { second: event.target.value })
            }}
          />
          {unchanged && (
            <p className="form-warning" id="interview-unchanged" role="alert">
              {first
                ? 'Todavía es igual a la primera. Agrega algo de la lista.'
                : 'Escribe tu respuesta, aunque sea corta.'}
            </p>
          )}
        </div>
        <div className="form-actions">
          <button className="primary-link" type="button" onClick={() => compare(current, answer)}>
            Ver qué mejoró
          </button>
          <button className="ghost-action" type="button" onClick={next}>
            {fromSummary ? 'Volver a mi camino' : 'Saltar'}
          </button>
        </div>
      </>
    )
  }

  function renderComparison(current: InterviewQuestion, answer: Answer) {
    const first = answer.first ?? ''
    const { gained, missing, segments } = compareAttempts(current.kind, first, answer.second)
    return (
      <>
        <div className="interview-review">
          <h3 ref={result} tabIndex={-1}>
            {!first
              ? 'Ya tienes una respuesta'
              : gained.length
                ? 'Tu respuesta ahora tiene más'
                : 'Así cambió tu respuesta'}
          </h3>
          <div className={first ? 'attempts' : 'attempts single'}>
            {first && (
              <section>
                <h4>Primer intento</h4>
                <p>{first}</p>
              </section>
            )}
            <section className="better">
              <h4>{first ? 'Segundo intento' : 'Tu respuesta'}</h4>
              <p>
                {segments.map(({ text, added }, index) =>
                  added && first ? <ins key={index}>{text}</ins> : text,
                )}
              </p>
            </section>
          </div>
          {gained.length > 0 && (
            <ul className="gains">
              {[...new Set(gained.map(({ quote }) => quote))].map((quote) => (
                <li key={quote}>
                  <strong>
                    <span aria-hidden="true">+ </span>
                    {signalList(gained.filter((item) => item.quote === quote))}
                  </strong>{' '}
                  «{quote}»
                </li>
              ))}
            </ul>
          )}
          {missing.length > 0 && (
            <p>
              <strong>Todavía puedes sumar:</strong> {lowerFirst(missing[0].label)}.
            </p>
          )}
        </div>
        <div className="form-actions">
          <button className="primary-link" type="button" onClick={next}>
            {nextLabel}
          </button>
          <button
            className="ghost-action"
            type="button"
            onClick={() => {
              onAnswer(current.id, { compared: false })
              window.requestAnimationFrame(() => retry.current?.focus())
            }}
          >
            Mejorarla más
          </button>
        </div>
      </>
    )
  }

  function renderQuestion(current: InterviewQuestion) {
    const answer = answerOf(current.id)
    return (
      <section className="interview" aria-labelledby="interview-question">
        <p className="interview-progress">
          <span className="meter" aria-hidden="true">
            {questions.map(({ id }, index) => (
              <i key={id} className={index <= step ? 'on' : undefined} />
            ))}
          </span>
          Pregunta {step + 1} de {questions.length} · {levels[current.level - 1]}
        </p>
        <h2 id="interview-question" ref={heading} tabIndex={-1}>
          {current.question}
        </h2>
        {(current.quote || current.note) && (
          <p className="interview-reason">
            {current.quote ? (
              <>
                La oferta dice: <mark>{current.quote}</mark>
              </>
            ) : (
              current.note
            )}
          </p>
        )}
        {current.tip && !answer.compared && <p>{current.tip}</p>}
        {answer.first === null
          ? renderFirst(current, answer)
          : answer.compared
            ? renderComparison(current, answer)
            : renderSecond(current, answer)}
        {step > 0 && !fromSummary && (
          <button className="text-action" type="button" onClick={() => goTo(step - 1)}>
            Pregunta anterior
          </button>
        )}
      </section>
    )
  }

  function renderSummary() {
    const improved = questions.filter((item) => hasImproved(item, answerOf(item.id))).length
    return (
      <section className="interview" aria-labelledby="interview-summary">
        <h2 id="interview-summary" ref={heading} tabIndex={-1}>
          {improved === questions.length
            ? `Mejoraste tus ${improved} respuestas`
            : improved
              ? `Mejoraste ${improved} de ${questions.length} respuestas`
              : 'Ya conoces las preguntas'}
        </h2>
        <p>
          {improved
            ? 'Así te quedan. Dilas en voz alta una vez más antes de la entrevista.'
            : 'Vuelve a una y prueba un segundo intento: ahí se nota la mejora.'}
        </p>
        <ol className="interview-summary">
          {questions.map((item, index) => {
            const { first, second, compared } = answerOf(item.id)
            const { gained } = compareAttempts(item.kind, first ?? '', second)
            return (
              <li key={item.id}>
                <p className="note">{levels[item.level - 1]}</p>
                <h3>{item.question}</h3>
                {compared && <blockquote>{second}</blockquote>}
                {compared ? (
                  <p>
                    <span className="status has">
                      <span aria-hidden="true">✓ </span>
                      {gained.length
                        ? `Sumaste ${lowerFirst(signalList(gained))}`
                        : 'Segundo intento hecho'}
                    </span>
                  </p>
                ) : (
                  <button
                    className="text-action"
                    type="button"
                    aria-label={`Intentarlo: ${item.question}`}
                    onClick={() => {
                      setFromSummary(true)
                      goTo(index)
                    }}
                  >
                    Intentarlo
                  </button>
                )}
              </li>
            )
          })}
        </ol>
        <div className="form-actions">
          {round + 1 < rounds.length && (
            <button className="primary-link" type="button" onClick={() => goTo(0, round + 1)}>
              Seguir con otras preguntas
            </button>
          )}
          <button className="ghost-action" type="button" onClick={onBack}>
            {backLabel}
          </button>
        </div>
      </section>
    )
  }

  return (
    <div className="page">
      <section className="band route-band">
        <div className="band-inner">
          <Topbar>
            <button className="ghost-action" type="button" onClick={onBack}>
              {backLabel}
            </button>
          </Topbar>
          <div className="route-title">
            <h1 ref={titleRef} tabIndex={-1}>
              Simula tu entrevista
            </h1>
            <p>
              <span>{title}</span>
              {comments && ' · Con comentarios de una IA'}
            </p>
          </div>
        </div>
      </section>
      <main className="route">
        <div className="path">{question ? renderQuestion(question) : renderSummary()}</div>
        <aside className="route-aside">
          <section>
            <h2>Cómo funciona</h2>
            <p>
              Respondes, ves qué faltó y lo intentas otra vez. Las preguntas suben de dificultad.
            </p>
          </section>
          <section>
            <h2>De dónde salen</h2>
            <p>
              Son preguntas comunes para este puesto. Si citan la oferta, verás la frase. La empresa
              puede preguntarte otras.
            </p>
          </section>
          <section>
            <h2>Tus respuestas</h2>
            <p>
              {comments
                ? 'Una IA en nuestro servidor lee tu primer intento para comentarlo. No lo guardamos y tu CV no se envía.'
                : 'No las enviamos.'}{' '}
              Se borran al cerrar o recargar esta pestaña.
            </p>
          </section>
        </aside>
      </main>
    </div>
  )
}
