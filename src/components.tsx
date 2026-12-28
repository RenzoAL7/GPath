import { useState, type ChangeEvent, type ReactNode } from 'react'
import { FiMoon, FiSun } from 'react-icons/fi'
import { cvSkill } from './lib/analysis'
import type { CvProfile } from './lib/cv'

function Logo({ name = true }: { name?: boolean }) {
  return (
    <a className="brand" href="/" aria-label="Ir al inicio de GrowPath">
      <img src="/gpath-mark.svg" alt="" width="34" height="34" />
      {name && <span className="brand-name">GrowPath</span>}
    </a>
  )
}

type Theme = 'light' | 'dark'

/** The first theme is chosen in public/theme.js, before the page is painted. */
function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>(() =>
    document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light',
  )
  const next = theme === 'dark' ? 'light' : 'dark'
  const label = next === 'dark' ? 'Cambiar a modo oscuro' : 'Cambiar a modo claro'

  function change() {
    document.documentElement.dataset.theme = next
    try {
      localStorage.setItem('growpath-theme', next)
    } catch {
      // Without storage the choice lasts until the page is reloaded.
    }
    setTheme(next)
  }

  return (
    <button
      className="theme-toggle"
      type="button"
      aria-label={label}
      title={label}
      onClick={change}
    >
      {next === 'dark' ? (
        <FiMoon size={22} aria-hidden="true" />
      ) : (
        <FiSun size={22} aria-hidden="true" />
      )}
    </button>
  )
}

/** With a title, the job being practiced takes the place of the name next to the logo. */
export function Topbar({ title, children }: { title?: ReactNode; children?: ReactNode }) {
  return (
    <div className="topbar">
      <Logo name={!title} />
      {title && <div className="topbar-title">{title}</div>}
      <ThemeToggle />
      {children}
    </div>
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
        {reading ? 'Leyendo tu CV…' : 'Elegir mi CV en PDF'}
      </label>
      {/* Writing the skills is only useful once a PDF could not be read. */}
      {(error || writing) && (
        <button
          className="text-action"
          type="button"
          disabled={reading}
          onClick={() => setWriting((visible) => !visible)}
        >
          {writing ? 'Ocultar' : 'Prefiero escribir mis habilidades'}
        </button>
      )}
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
  kindOf,
  onToggle,
}: {
  legend: string
  skills: string[]
  cv: CvProfile | null
  /** Says whether the offer demands each skill or only prefers it. */
  kindOf?: (name: string) => string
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
          <span>
            {name}
            {kindOf && <small> {kindOf(name)}</small>}
          </span>
        </label>
      ))}
    </fieldset>
  )
}
