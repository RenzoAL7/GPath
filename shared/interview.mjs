import { anyRole, internKind, roleFamily } from './roles.mjs'

// Interview questions for a job title or one offer. They are chosen by rules, so the same
// input always gives the same questions, and those that come from the offer show its words.
// Every round goes up: introduction, your experience, a case of the job and the hard one.

export const levels = ['Para empezar', 'Tu experiencia', 'Un caso del puesto', 'La más difícil']

const maxGaps = 2
const maxRounds = 5
const minimumRound = 2
const commonCase = 'Es un caso común en este puesto.'
const commonStory = 'Es común en las entrevistas.'

const situationQuestions = {
  customers: {
    kind: 'case',
    question: 'Un cliente te reclama, molesto, por algo que no fue tu culpa. ¿Qué haces?',
    points: [
      'Primero escuchas y entiendes el problema',
      'Qué solución le das o a quién acudes',
      'Cómo confirmas que quedó resuelto',
    ],
    avoid: 'Decir «el cliente siempre tiene la razón» y quedarte ahí.',
  },
  sales: {
    kind: 'case',
    question: 'Vas a mitad de mes y estás lejos de la meta. ¿Qué haces?',
    points: [
      'Revisas en qué parte se están perdiendo las ventas',
      'Qué cambiarías esa misma semana',
      'Cuándo y a quién le pedirías apoyo',
    ],
    avoid: 'Echarle la culpa a los clientes o al precio.',
  },
  pressure: {
    kind: 'case',
    question: 'Te piden dos cosas urgentes para la misma hora. ¿Cómo decides cuál va primero?',
    points: [
      'Qué preguntas para saber cuál importa más',
      'A quién avisas si no llegas con todo',
      'Un ejemplo de cuando ya te pasó',
    ],
    avoid: 'Decir que puedes con todo.',
  },
  detail: {
    kind: 'case',
    question: 'Ya entregaste un trabajo y encuentras un error tuyo. ¿Qué haces?',
    points: [
      'Avisas pronto y dices a qué afecta',
      'Cómo lo corriges',
      'Qué cambias para que no se repita',
    ],
    avoid: 'Decir que nunca te equivocas.',
  },
  leadership: {
    kind: 'story',
    question: 'Cuéntame de una vez que guiaste a otras personas. ¿Cómo las organizaste?',
    points: [
      'Cuántas personas eran y qué tenían que lograr',
      'Cómo repartiste el trabajo',
      'Qué hiciste cuando algo no salió',
    ],
    avoid: 'Contar solo el resultado, sin decir cómo lo organizaste.',
  },
  communication: {
    kind: 'story',
    question: 'Cuéntame de una vez que explicaste algo complicado a alguien de otra área.',
    points: [
      'Un ejemplo real de algo que explicaste',
      'Cómo lo dijiste con palabras simples',
      'Cómo supiste que te entendió',
    ],
    avoid: 'Llenar tu respuesta de palabras técnicas.',
  },
  teamwork: {
    kind: 'story',
    question: 'Cuéntame de un trabajo en grupo que se complicó. ¿Qué hiciste tú?',
    points: [
      'Qué pasó, sin culpar a nadie',
      'Qué hiciste tú, no solo el grupo',
      'Cómo terminó y qué aprendiste',
    ],
    avoid: 'Hablar mal de las personas del grupo.',
  },
  problems: {
    kind: 'story',
    question: 'Cuéntame de un problema difícil que resolviste.',
    points: [
      'Qué lo hacía difícil',
      'Qué opciones pensaste y por qué elegiste una',
      'Qué resultado tuviste',
    ],
    avoid: 'Explicar mucho el problema y muy poco lo que hiciste.',
  },
  initiative: {
    kind: 'story',
    question: 'Cuéntame de algo que mejoraste sin que te lo pidieran.',
    points: [
      'Qué viste que se podía mejorar',
      'Qué hiciste y con quién lo conversaste',
      'Qué cambió después',
    ],
    avoid: 'Decir que tienes iniciativa sin dar un ejemplo.',
  },
  learning: {
    kind: 'story',
    question: 'Cuéntame de algo que aprendiste por tu cuenta.',
    points: ['Por qué quisiste aprenderlo', 'Cómo lo hiciste', 'Dónde lo usaste después'],
    avoid: 'Nombrar varios cursos sin decir qué hiciste con ellos.',
  },
}

const commonQuestions = [
  {
    id: 'company',
    kind: 'fact',
    question: '¿Qué sabes de nuestra empresa?',
    note: 'La hacen para ver si te informaste antes de ir.',
    points: [
      'A qué se dedica y a quién atiende',
      'Algo que leíste en su web oficial',
      'Cómo ayuda este puesto a la empresa',
    ],
    avoid: 'Repetir solo lo que dice la oferta.',
  },
  {
    id: 'why-you',
    kind: 'gap',
    question: '¿Por qué deberíamos elegirte?',
    note: 'Es una pregunta común al final de la entrevista.',
    points: [
      'Dos cosas que pide el puesto y tú ya haces',
      'Un ejemplo que lo demuestre',
      'Qué te interesa de este puesto',
    ],
    avoid: 'Compararte con otras personas que no conoces.',
  },
  {
    id: 'weakness',
    kind: 'gap',
    question: '¿Qué es lo que más te costaría de este puesto?',
    note: 'Es otra forma de preguntarte por tus debilidades.',
    points: [
      'Algo real, que no sea lo principal del puesto',
      'Qué estás haciendo para mejorarlo',
      'Cómo pedirías apoyo',
    ],
    avoid: 'Responder «soy muy perfeccionista».',
  },
  {
    id: 'mistake',
    kind: 'story',
    question: 'Cuéntame de un error que cometiste y qué hiciste después.',
    note: 'Quieren saber cómo reaccionas, no si te equivocas.',
    points: ['Qué pasó, sin excusas', 'Cómo lo resolviste', 'Qué haces distinto desde entonces'],
    avoid: 'Decir que no recuerdas ninguno.',
  },
]

const opening = {
  id: 'opening',
  kind: 'intro',
  question: 'Cuéntame de ti y por qué te interesa este puesto.',
  note: 'Con esta suelen empezar.',
  points: [
    'Qué estudias o haces hoy, en una o dos frases',
    'Algo que ya hiciste y se parece a este trabajo',
    'Un motivo concreto para querer este puesto',
  ],
  avoid: 'Contar toda tu vida o leer tu CV en voz alta.',
}

// Interns are asked about their studies first, because most have no job to talk about yet.
const internQuestions = {
  opening: {
    ...opening,
    question: 'Cuéntame de ti y por qué quieres hacer tus prácticas aquí.',
    points: [
      'Qué estudias, o si ya terminaste la carrera',
      'Un curso o proyecto que se parezca a este puesto',
      'Qué quieres aprender aquí, en concreto',
    ],
  },
  project: {
    id: 'intern-project',
    kind: 'story',
    question: 'Cuéntame de un trabajo de la universidad o el instituto que te salió bien.',
    note: 'La hacen cuando todavía no tienes mucha experiencia.',
    points: [
      'De qué trataba y para qué servía',
      'Qué parte hiciste tú',
      'Cómo terminó y qué aprendiste',
    ],
    avoid: 'Hablar solo de la nota.',
  },
  exams: {
    id: 'intern-exams',
    kind: 'case',
    question: 'Se te cruzan los exámenes finales con una entrega del trabajo. ¿Qué haces?',
    note: 'Es común cuando estudias y practicas a la vez.',
    points: [
      'Avisas tus fechas de examen con tiempo',
      'Qué adelantas o acuerdas con tu jefe',
      'Cómo te organizas esos días',
    ],
    avoid: 'Decir que no te va a pasar.',
  },
  whyYou: {
    id: 'intern-why-you',
    kind: 'gap',
    question: 'Todavía tienes poca experiencia. ¿Por qué deberíamos elegirte?',
    note: 'Quieren ver qué ofreces, no que te disculpes.',
    points: [
      'Algo de tus estudios que sirva para el puesto',
      'Un ejemplo de algo que aprendiste rápido',
      'Qué te interesa de esta área',
    ],
    avoid: 'Decir solo que tienes muchas ganas.',
  },
}

function toolQuestion({ technical, quotes, skills }) {
  const owned = technical.filter((name) => skills?.some((skill) => skill.name === name))
  if (!technical.length || (skills && !owned.length)) return null
  const lineOf = (name) => skills?.find((skill) => skill.name === name && skill.line)
  const name =
    owned.find((item) => lineOf(item)?.example) ??
    owned.find((item) => lineOf(item)) ??
    owned[0] ??
    technical[0]
  const line = lineOf(name)?.line
  return {
    id: `tool-${name}`,
    kind: 'story',
    question: `Cuéntame de una vez que usaste ${name} para resolver algo.`,
    quote: quotes[name] ?? null,
    points: ['Qué problema había', `Qué hiciste tú con ${name}`, 'Qué cambió gracias a eso'],
    tip: line
      ? `En tu CV dice «${line.replace(/[.;,\s]+$/, '')}». Puedes partir de ahí.`
      : 'Puede ser de un trabajo, un curso o un proyecto tuyo. Si todavía no lo usaste, dilo y cuenta cómo lo aprenderías.',
    avoid: 'Decir solo que lo manejas, sin un ejemplo.',
  }
}

function gapQuestions({ technical, quotes, skills, fromCv }) {
  if (!skills) return []
  return technical
    .filter((name) => !skills.some((skill) => skill.name === name))
    .map((name) => ({
      id: `gap-${name}`,
      kind: 'gap',
      question: fromCv
        ? `Pedimos ${name} y no lo vemos en tu CV. ¿Cómo lo resolverías?`
        : `Pedimos ${name}. Si todavía no lo manejas, ¿cómo lo resolverías?`,
      // The CV stays in the tab, so the server never learns what it lacks.
      sent: `Pedimos ${name}. Si todavía no lo manejas, ¿cómo lo resolverías?`,
      quote: quotes[name] ?? null,
      points: [
        'Hasta dónde llegas hoy, con honestidad',
        'Algo parecido que ya sabes usar',
        'Qué harías para aprenderlo y en cuánto tiempo',
      ],
      avoid: 'Decir que lo dominas si no es así: te pueden pedir una prueba.',
    }))
}

function profileQuestion({ kind, name, text }) {
  if (kind === 'cycle')
    return {
      id: 'cycle',
      kind: 'fact',
      question: '¿En qué ciclo estás y qué horario tienes disponible?',
      quote: text,
      points: [
        'Tu ciclo y cuándo terminas',
        'Qué días y horas puedes trabajar',
        'Si tu universidad o instituto pide un convenio',
      ],
      avoid: 'Prometer un horario que choca con tus clases.',
    }
  if (kind === 'language') {
    const language = name.split(' ')[0].toLocaleLowerCase('es')
    if (/t[eé]cnico/i.test(name))
      return {
        id: `language-${language}`,
        kind: 'story',
        question: `¿Cómo usas el ${language} en tu trabajo o tus estudios?`,
        quote: text,
        points: [
          `Qué lees o escribes en ${language}`,
          'Un ejemplo reciente',
          'Qué haces cuando no entiendes algo',
        ],
        avoid: 'Decir un nivel que no podrías demostrar.',
      }
    return {
      id: `language-${language}`,
      kind: 'fact',
      question: `¿Puedes presentarte en ${language}?`,
      quote: text,
      points: [
        'Tu nombre y a qué te dedicas',
        'Algo que hiciste en un trabajo o curso',
        'Por qué te interesa el puesto',
      ],
      tip: `Respóndela en ${language}, en voz alta y en menos de un minuto.`,
      avoid: 'Memorizar un texto largo: te pueden hacer otra pregunta encima.',
    }
  }
  if (kind === 'experience' && /^\d/.test(name))
    return {
      id: 'experience',
      kind: 'story',
      question: `Buscamos ${name} de experiencia. ¿Qué has hecho que se parezca a este puesto?`,
      quote: text,
      points: [
        'Cuánto tiempo y dónde, aunque sean prácticas o proyectos',
        'Una tarea parecida a las de este puesto',
        'Qué podrías hacer desde la primera semana',
      ],
      avoid: 'Inventar tiempo de experiencia: pueden pedir referencias.',
    }
  if (kind === 'study')
    return {
      id: 'study',
      kind: 'story',
      question: '¿Qué aprendiste en tus estudios que te sirva para este puesto?',
      quote: text,
      points: [
        'Un curso o trabajo concreto',
        'Cómo lo usarías aquí',
        'Qué quieres seguir aprendiendo',
      ],
      avoid: 'Listar cursos sin decir para qué te sirven.',
    }
  return null
}

function salaryQuestion({ salary, fromRole }) {
  return salary
    ? {
        id: 'salary',
        kind: 'fact',
        question: `El puesto ofrece ${salary}. ¿Va con lo que buscas?`,
        note: 'La oferta menciona ese monto.',
        points: [
          'Si te funciona o no, sin rodeos',
          'Preguntas si es bruto o neto',
          'Preguntas por los beneficios y el tipo de contrato',
        ],
        avoid: 'Aceptar sin saber cuánto recibirías al mes.',
      }
    : {
        id: 'salary',
        kind: 'fact',
        question: '¿Cuánto esperas ganar?',
        note: fromRole
          ? 'Cuesta porque nadie quiere decir el número primero.'
          : 'La oferta no dice el sueldo, así que pueden preguntártelo.',
        points: [
          'Un rango, no un solo número',
          'En qué te basas: lo que pagan puestos parecidos',
          'Que lo puedes conversar según los beneficios',
        ],
        avoid: 'Responder «lo que ustedes digan».',
      }
}

function closingQuestion({ salary, workMode, fromRole }) {
  const unclear = fromRole
    ? []
    : [...(salary ? [] : ['el sueldo']), ...(workMode ? [] : ['la modalidad'])]
  return {
    id: 'closing',
    kind: 'fact',
    question: '¿Tienes alguna pregunta para nosotros?',
    note: unclear.length
      ? `La oferta no aclara ${unclear.join(' ni ')}. Este es el momento de preguntarlo.`
      : 'Con esta suelen terminar.',
    points: [
      ...(salary ? [] : ['Cuál es el rango de sueldo']),
      ...(workMode ? [] : ['Si es presencial, híbrido o remoto']),
      'Cómo es un día normal en el puesto',
      'Qué esperan de ti en los primeros tres meses',
      'Cuándo te darían una respuesta',
    ].slice(0, 3),
    avoid: 'Decir que no tienes preguntas.',
  }
}

/** Takes one of each list in turn, so a round mixes different kinds of question. */
function interleave(lists) {
  const longest = Math.max(...lists.map((list) => list.length))
  return Array.from({ length: longest }, (_, index) =>
    lists.flatMap((list) => list.slice(index, index + 1)),
  ).flat()
}

/** One question of each level per round, so every round gets harder as it goes. */
function climb(byLevel) {
  const longest = Math.min(maxRounds, Math.max(...byLevel.map((list) => list.length)))
  return Array.from({ length: longest }, (_, round) =>
    byLevel.flatMap((list, index) =>
      list.slice(round, round + 1).map((item) => ({ ...item, level: index + 1 })),
    ),
  ).filter((round) => round.length >= minimumRound)
}

const once = (list) => {
  const seen = new Set()
  return list.filter(({ id }) => !seen.has(id) && seen.add(id))
}

/**
 * Returns rounds of up to four questions, one per level. `fromRole` means the person only
 * wrote a job title, so nothing is attributed to an offer. `skills` is null when the person
 * has not shared a CV or marked any skill.
 */
export function interviewRounds(offer) {
  const family = roleFamily(offer.role)
  const intern = internKind(offer.role)
  const profile = once(
    ['experience', 'study', 'language', 'cycle']
      .flatMap((kind) => offer.general.filter((item) => item.kind === kind))
      .map(profileQuestion)
      .filter(Boolean),
  )
  const situations = offer.situations.flatMap(({ id, text }) =>
    situationQuestions[id] ? [{ id, quote: text, ...situationQuestions[id] }] : [],
  )
  const ofKind = (kind) => situations.filter((item) => item.kind === kind)
  const common = Object.fromEntries(commonQuestions.map((item) => [item.id, item]))
  const asCase = (item) => ({ ...item, kind: 'case', note: commonCase })
  const roleCases = family.cases.map(asCase)
  const roleStories = family.stories.map((id) => ({
    id,
    note: commonStory,
    ...situationQuestions[id],
  }))
  const tool = toolQuestion(offer)
  const byLevel = [
    [intern ? internQuestions.opening : opening],
    once([
      ...(tool ? [tool] : []),
      ...interleave([profile, ofKind('story')]),
      ...(intern ? [internQuestions.project] : []),
      ...roleStories,
      // The question about details already asks about a mistake.
      ...(situations.some(({ id }) => id === 'detail') ? [] : [common.mistake]),
    ]),
    once([
      ...interleave([
        roleCases,
        ofKind('case'),
        intern === 'student' ? [internQuestions.exams] : [],
      ]),
      ...anyRole.cases.map(asCase),
    ]),
    once([
      ...gapQuestions(offer).slice(0, maxGaps),
      ...(intern ? [internQuestions.whyYou] : []),
      common.weakness,
      // The pay of an internship is usually fixed, so it is rarely asked.
      ...(intern ? [] : [salaryQuestion(offer), common['why-you']]),
      closingQuestion(offer),
      ...(offer.fromRole ? [] : [common.company]),
    ]),
  ]
  return climb(byLevel).map((round) =>
    round.map((item) => ({ quote: null, note: null, tip: null, ...item })),
  )
}
