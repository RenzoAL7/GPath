import { useState, type ChangeEvent, type ReactNode } from 'react'
import { cvSkill } from './lib/analysis'
import type { CvProfile } from './lib/cv'

export function Logo() {
  return (
    <a className="brand" href="/" aria-label="Ir al inicio de GrowPath">
      <img src="/gpath-mark.svg" alt="" width="34" height="34" />
      <span className="brand-name">GrowPath</span>
    </a>
  )
}

export function CvPicker({
  id,
  cv,
  reading,
  error,
  onFile,
  onSkills,
  onRemove,
}: {
  id: string
  cv: CvProfile | null
  reading: boolean
  error: string
  onFile: (file: File) => void
  onSkills: (value: string) => void
  onRemove: () => void
}) {
  const [writing, setWriting] = useState(false)
  const [skills, setSkills] = useState('')

  if (cv)
    return (
      <div className="cv-loaded">
        <span className="cv-name">{cv.label}</span>
        <button className="ghost-action" type="button" onClick={onRemove}>
          Quitar
        </button>
      </div>
    )

  return (
    <div className="cv-picker">
      <input
        className="visually-hidden"
        id={id}
        type="file"
        accept="application/pdf,.pdf"
        disabled={reading}
        onChange={(event: ChangeEvent<HTMLInputElement>) => {
          const file = event.target.files?.[0]
          event.target.value = ''
          if (file) onFile(file)
        }}
      />
      <label className="cv-drop" htmlFor={id}>
        {reading ? 'Leyendo tu CV…' : 'Elegir PDF'}
      </label>
      <button
        className="text-action"
        type="button"
        disabled={reading}
        onClick={() => setWriting((visible) => !visible)}
      >
        {writing ? 'Ocultar' : 'Prefiero escribir mis habilidades'}
      </button>
      {writing && (
        <div className="cv-skills">
          <label htmlFor={`${id}-skills`}>Tus habilidades, separadas por comas</label>
          <div className="input-row">
            <input
              id={`${id}-skills`}
              value={skills}
              placeholder="SQL, Excel, Python"
              onChange={(event) => setSkills(event.target.value)}
            />
            <button
              className="ghost-action"
              type="button"
              disabled={!skills.trim()}
              onClick={() => onSkills(skills)}
            >
              Usar
            </button>
          </div>
        </div>
      )}
      {error && (
        <p className="cv-error" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}

export function Requirement({
  name,
  kind,
  quote,
  cv,
  open,
  onToggle,
}: {
  name: string
  kind: string
  quote: string | null
  cv: CvProfile | null
  open: boolean
  onToggle: () => void
}) {
  const owned = cvSkill(name, cv)
  return (
    <li className="requirement">
      <button aria-expanded={open} type="button" onClick={onToggle}>
        <span className="requirement-name">
          {name} <small>{kind}</small>
        </span>
        {cv ? (
          <span className={`status ${owned ? 'has' : 'missing'}`}>
            <span aria-hidden="true">{owned ? '✓ ' : '○ '}</span>
            {owned ? 'Lo tienes' : 'Te falta'}
          </span>
        ) : (
          <span className="see-quote">{open ? 'Ocultar cita' : 'Ver cita'}</span>
        )}
      </button>
      {open && (
        <div className="requirement-quotes">
          <p>
            <strong>En la oferta:</strong>{' '}
            {quote ? <mark>{quote}</mark> : 'Detectado en el texto, sin cita disponible.'}
          </p>
          {cv && (
            <p>
              <strong>{cv.source === 'pdf' ? 'En tu CV:' : 'Tus habilidades:'}</strong>{' '}
              {!owned ? 'no lo encontramos.' : (owned.line ?? 'lo indicaste tú.')}
            </p>
          )}
        </div>
      )}
    </li>
  )
}

export function Stop({
  id,
  number,
  title,
  aside,
  last = false,
  children,
}: {
  id: string
  number: ReactNode
  title: string
  aside?: ReactNode
  last?: boolean
  children: ReactNode
}) {
  return (
    <li className={`stop ${last ? 'last' : ''}`}>
      <div className="stop-rail" aria-hidden="true">
        <span>{number}</span>
      </div>
      <section className="stop-body" aria-labelledby={id}>
        <div className="stop-heading">
          <h2 id={id}>{title}</h2>
          {aside && <span>{aside}</span>}
        </div>
        {children}
      </section>
    </li>
  )
}

/** Lets people mark what they know without a CV. Each tap updates the page. */
export function SkillChecks({
  legend,
  skills,
  cv,
  onToggle,
}: {
  legend: string
  skills: string[]
  cv: CvProfile | null
  onToggle: (name: string) => void
}) {
  return (
    <fieldset className="skill-checks">
      <legend>{legend}</legend>
      {skills.map((name) => (
        <label key={name}>
          <input
            type="checkbox"
            checked={Boolean(cvSkill(name, cv))}
            onChange={() => onToggle(name)}
          />
          {name}
        </label>
      ))}
    </fieldset>
  )
}
