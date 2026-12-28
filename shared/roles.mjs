// Everyday cases for each area of a company, chosen by the words in the job title. They are
// common situations, not something the offer says, and the practice shows them that way.

const word = (source) => new RegExp(`(?<!\\p{L})(?:${source})`, 'iu')

const families = [
  {
    id: 'leader',
    pattern: word(
      'jef[ea](?!tura)|supervis|coordinador|gerente|l[ií]der|encargad|director|team\\s+lead|(?<!(?:community|account|project|product)\\s+)manager',
    ),
    stories: ['leadership', 'problems'],
    cases: [
      {
        id: 'leader-conflict',
        question: 'Dos personas de tu equipo discutieron y ya no se hablan. ¿Qué haces?',
        points: [
          'Escuchas a cada una por separado',
          'Qué acuerdo buscas entre las dos',
          'Cómo revisas después si funcionó',
        ],
        avoid: 'Esperar a que se les pase.',
      },
      {
        id: 'leader-late',
        question: 'Quien mejor rinde en tu equipo empieza a incumplir fechas. ¿Cómo lo manejas?',
        points: [
          'Conversas en privado y preguntas qué pasa',
          'Qué le pides y desde cuándo',
          'Qué haces si se repite',
        ],
        avoid: 'Dejarlo pasar porque rinde bien.',
      },
    ],
  },
  {
    id: 'data',
    pattern: word(
      'datos|data|anal[ií]tica|analytics|bi(?!\\p{L})|business\\s+intelligence|inteligencia\\s+(?:de\\s+negocios|comercial)|estad[ií]stic|reportes',
    ),
    stories: ['problems', 'initiative'],
    cases: [
      {
        id: 'data-wrong',
        question:
          'Tu jefe ya presentó un número de tu reporte y descubres que está mal. ¿Qué haces?',
        points: [
          'Avisas pronto y dices cuánto cambia',
          'Cómo encuentras de dónde salió el error',
          'Qué revisas la próxima vez antes de enviar',
        ],
        avoid: 'Corregirlo en silencio.',
      },
      {
        id: 'data-two-figures',
        question:
          'Ventas y Finanzas te dan dos cifras distintas del mismo mes. ¿Cómo averiguas cuál es la correcta?',
        points: [
          'Preguntas qué cuenta cada área en su cifra',
          'Qué comparas para hallar la diferencia',
          'Cómo se lo explicas a las dos áreas',
        ],
        avoid: 'Elegir la cifra que se ve mejor.',
      },
    ],
  },
  {
    id: 'support',
    pattern: word(
      'soporte|help\\s?desk|mesa\\s+de\\s+ayuda|t[eé]cnic[oa]\\s+(?:de\\s+|en\\s+)?(?:pc|c[oó]mputo|computadoras|redes)',
    ),
    stories: ['problems', 'learning'],
    cases: [
      {
        id: 'support-nothing-works',
        question: 'Una persona te dice «no funciona nada» y está apurada. ¿Qué le preguntas?',
        points: [
          'La tranquilizas y preguntas qué estaba haciendo',
          'Qué revisas primero para descartar lo simple',
          'Qué le ofreces mientras lo arreglas',
        ],
        avoid: 'Llenarla de palabras técnicas.',
      },
      {
        id: 'support-stuck',
        question: 'Llevas una hora con un problema y no encuentras la causa. ¿Qué haces?',
        points: [
          'Qué anotas de lo que ya probaste',
          'Cuándo y a quién le pides ayuda',
          'Qué le dices a la persona que espera',
        ],
        avoid: 'Seguir probando sin avisar a nadie.',
      },
    ],
  },
  {
    id: 'tech',
    pattern: word(
      'desarroll(?:o\\s+(?:de\\s+)?(?:software|web|sistemas|aplicaciones)|ador)|programador|software|sistemas(?!\\s+(?:integrados|de\\s+gesti[oó]n))|backend|frontend|front[-\\s]?end|back[-\\s]?end|full[-\\s]?stack|devops|cloud|developer|tester|qa(?!\\p{L})|web(?!\\p{L})|ciberseguridad|seguridad\\s+de\\s+la\\s+informaci[oó]n|machine\\s+learning|inteligencia\\s+artificial|ti(?!\\p{L})',
    ),
    stories: ['problems', 'learning'],
    cases: [
      {
        id: 'tech-friday',
        question: 'Un cambio que subiste deja la página caída un viernes en la tarde. ¿Qué haces?',
        points: [
          'Avisas y regresas a la versión anterior',
          'Cómo buscas la causa con calma',
          'Qué cambias para que no se repita',
        ],
        avoid: 'Intentar arreglarlo a escondidas.',
      },
      {
        id: 'tech-legacy',
        question: 'Te toca arreglar algo que hizo otra persona y nadie te lo explica. ¿Qué haces?',
        points: [
          'Cómo entiendes qué hace antes de tocarlo',
          'Qué pruebas para no romper lo demás',
          'Qué dejas escrito para quien venga después',
        ],
        avoid: 'Criticar a quien lo hizo o rehacerlo todo.',
      },
    ],
  },
  {
    id: 'people',
    pattern: word(
      'recursos\\s+humanos|rr\\.?\\s?hh|hr(?!\\p{L})|human\\s+resources|gesti[oó]n\\s+(?:humana|de\\s+personas)|talento|selecci[oó]n|reclutamiento|reclutador|bienestar|planillas|n[oó]minas?(?!\\p{L})|capacitaci[oó]n|compensaciones|people(?!\\p{L})',
    ),
    stories: ['communication', 'teamwork'],
    cases: [
      {
        id: 'people-wrong-fit',
        question:
          'El jefe de un área quiere contratar a alguien que no cumple el perfil. ¿Qué le dices?',
        points: [
          'Preguntas qué vio en esa persona',
          'Qué le muestras de lo que pidió el puesto',
          'Qué propones, como otra entrevista o una prueba',
        ],
        avoid: 'Aceptar sin decir lo que piensas.',
      },
      {
        id: 'people-salary',
        question: 'Una persona te pregunta cuánto gana su compañero. ¿Qué le respondes?',
        points: [
          'Explicas que no puedes compartir ese dato',
          'Averiguas qué le preocupa de verdad',
          'Con quién puede conversar sobre su propio sueldo',
        ],
        avoid: 'Darle una pista para salir del paso.',
      },
    ],
  },
  {
    id: 'finance',
    pattern: word(
      'contab|contador|finanz|financ|tesorer|auditor|tribut|impuestos|costos|presupuest|cr[eé]ditos?(?!\\p{L})|cobranza|riesgos|facturaci[oó]n|cuentas\\s+por|banca(?!\\p{L})|inversiones',
    ),
    stories: ['problems', 'learning'],
    cases: [
      {
        id: 'finance-mismatch',
        question: 'Es cierre de mes y una cuenta no cuadra. ¿Qué haces?',
        points: [
          'Qué comparas primero para ubicar la diferencia',
          'A quién le pides el sustento que falta',
          'Cuándo avisas que el cierre puede demorar',
        ],
        avoid: 'Ajustar el monto para que cuadre.',
      },
      {
        id: 'finance-invoice',
        question: 'Te piden registrar una factura sin sustento porque «es urgente». ¿Qué haces?',
        points: [
          'Explicas qué documento falta y por qué',
          'Qué puedes avanzar mientras llega',
          'A quién le consultas si insisten',
        ],
        avoid: 'Registrarla y buscar el sustento después.',
      },
    ],
  },
  {
    id: 'logistics',
    pattern: word(
      'log[ií]stic|compras(?!\\p{L})|abastecimiento|almac[eé]n|inventario|supply|procurement|comercio\\s+exterior|importaci|exportaci|distribuci[oó]n|despacho|planeamiento\\s+de\\s+(?:la\\s+)?demanda',
    ),
    stories: ['problems', 'teamwork'],
    cases: [
      {
        id: 'logistics-supplier',
        question: 'Un proveedor te avisa que su entrega llegará una semana tarde. ¿Qué haces?',
        points: [
          'Revisas cuánto stock queda y a quién afecta',
          'Qué negocias con él o qué otra opción buscas',
          'A qué áreas les avisas y cuándo',
        ],
        avoid: 'Avisar recién cuando falte el producto.',
      },
      {
        id: 'logistics-count',
        question: 'El sistema dice que hay 50 cajas y en el almacén cuentan 46. ¿Qué haces?',
        points: [
          'Pides otro conteo y buscas en otra ubicación',
          'Qué movimientos revisas',
          'A quién le avisas antes de corregir el sistema',
        ],
        avoid: 'Cambiar el número para que cuadre.',
      },
    ],
  },
  {
    id: 'marketing',
    pattern: word(
      'marketing|mercadeo|publicidad|dise[nñ]|community|comunicaci|redes\\s+sociales|social\\s+media|contenidos?(?!\\p{L})|audiovisual|marcas?(?!\\p{L})|brand|eventos|ux(?!\\p{L})',
    ),
    stories: ['initiative', 'problems'],
    cases: [
      {
        id: 'marketing-comments',
        question: 'Publicas algo de la marca y llegan comentarios negativos. ¿Qué haces?',
        points: [
          'Lees qué reclaman antes de responder',
          'Con quién coordinas la respuesta',
          'Qué aprendes para la siguiente publicación',
        ],
        avoid: 'Borrar los comentarios.',
      },
      {
        id: 'marketing-rejected',
        question: 'No les gusta tu propuesta y la entrega es mañana. ¿Cómo lo manejas?',
        points: [
          'Preguntas qué es lo que no funciona',
          'Qué cambias primero con el tiempo que queda',
          'Qué muestras antes de la entrega final',
        ],
        avoid: 'Defender tu idea sin escuchar.',
      },
    ],
  },
  {
    id: 'projects',
    pattern: word(
      'proyectos?(?!\\p{L})|pmo(?!\\p{L})|project|product\\s+(?:owner|manager)|producto(?!\\p{L})|scrum',
    ),
    stories: ['teamwork', 'problems'],
    cases: [
      {
        id: 'projects-late',
        question: 'Faltan dos semanas para la entrega y el proyecto va atrasado. ¿Qué haces?',
        points: [
          'Ubicas qué está frenando el avance',
          'Qué se puede mover o quitar, y con quién lo acuerdas',
          'Cómo y cuándo lo comunicas',
        ],
        avoid: 'Decir que todo va bien hasta el último día.',
      },
      {
        id: 'projects-scope',
        question: 'A mitad del proyecto te piden algo que no estaba acordado. ¿Qué respondes?',
        points: [
          'Preguntas para qué lo necesitan',
          'Cuánto tiempo cuesta y qué se movería',
          'Quién decide y cómo queda por escrito',
        ],
        avoid: 'Aceptarlo sin revisar el plazo.',
      },
    ],
  },
  {
    id: 'operations',
    pattern: word(
      'operaciones|procesos|calidad|producci[oó]n|mejora\\s+continua|planta(?!\\p{L})|mantenimiento|seguridad\\s+(?:y\\s+salud|industrial|ocupacional)|ssoma|sst(?!\\p{L})|sistemas\\s+(?:integrados|de\\s+gesti[oó]n)|ingenier[ií]a\\s+industrial',
    ),
    stories: ['initiative', 'teamwork'],
    cases: [
      {
        id: 'operations-slow',
        question: 'Un proceso tarda el doble de lo previsto y nadie sabe por qué. ¿Cómo empiezas?',
        points: [
          'Conversas con quienes hacen ese trabajo',
          'Qué mides para ubicar dónde se demora',
          'Qué cambio pequeño probarías primero',
        ],
        avoid: 'Proponer un cambio sin haber visto el proceso.',
      },
      {
        id: 'operations-quality',
        question:
          'Encuentras un producto con fallas justo antes de que salga el pedido. ¿Qué haces?',
        points: [
          'Lo separas y avisas antes de que salga',
          'Cómo revisas si hay más con la misma falla',
          'Qué propones para que no se repita',
        ],
        avoid: 'Dejarlo pasar para no demorar la entrega.',
      },
    ],
  },
  {
    id: 'legal',
    pattern: word('legal|derecho|abogad|jur[ií]dic|compliance|cumplimiento|contratos|societari'),
    stories: ['communication', 'problems'],
    cases: [
      {
        id: 'legal-contract',
        question: 'Un área quiere firmar hoy un contrato que no terminaste de revisar. ¿Qué haces?',
        points: [
          'Qué revisas primero por ser lo más riesgoso',
          'Qué plazo le propones al área',
          'A quién le consultas si insisten en firmar',
        ],
        avoid: 'Aprobarlo para no frenar al área.',
      },
      {
        id: 'legal-plain-words',
        question: 'Te piden explicar un riesgo legal a alguien de otra área. ¿Cómo lo haces?',
        points: [
          'Qué puede pasar, en palabras simples',
          'Un ejemplo de su propio trabajo',
          'Qué le recomiendas hacer',
        ],
        avoid: 'Citar artículos de la ley y quedarte ahí.',
      },
    ],
  },
  {
    id: 'service',
    pattern: word(
      'atenci[oó]n|recepcion|call\\s?center|contact\\s+center|servicio\\s+al\\s+cliente|experiencia\\s+del\\s+cliente|customer|post\\s?venta',
    ),
    stories: ['problems', 'teamwork'],
    cases: [
      {
        id: 'service-ignored',
        question:
          'Un cliente te escribe molesto porque nadie le responde hace tres días. ¿Qué haces?',
        points: [
          'Te disculpas y confirmas cuál es su problema',
          'Qué revisas antes de prometerle algo',
          'Qué plazo le das y cómo haces que se cumpla',
        ],
        avoid: 'Responderle con un mensaje copiado.',
      },
      {
        id: 'service-unknown',
        question:
          'Un cliente te pregunta algo que no sabes y quiere la respuesta ya. ¿Qué le dices?',
        points: [
          'Reconoces que lo vas a confirmar',
          'Dónde o con quién lo averiguas',
          'Cómo te aseguras de que reciba la respuesta',
        ],
        avoid: 'Inventar una respuesta para salir del paso.',
      },
    ],
  },
  {
    id: 'sales',
    pattern: word(
      'vend|ventas?(?!\\p{L})|comercial|asesor|ejecutiv|televentas|sales|account|kam(?!\\p{L})|business\\s+development|negocios',
    ),
    stories: ['initiative', 'learning'],
    cases: [
      {
        id: 'sales-expensive',
        question: 'Un cliente te dice «está muy caro, lo voy a pensar». ¿Qué le respondes?',
        points: [
          'Preguntas con qué lo está comparando',
          'Qué le muestras que sí le sirve a ese cliente',
          'Cómo quedan para volver a hablar',
        ],
        avoid: 'Bajar el precio de inmediato.',
      },
      {
        id: 'sales-wrong-product',
        question: 'Un cliente quiere comprar algo que no le va a servir. ¿Se lo vendes?',
        points: [
          'Qué le preguntas para entender qué necesita',
          'Qué le recomiendas en su lugar',
          'Por qué te conviene que vuelva',
        ],
        avoid: 'Decir que una venta es una venta.',
      },
    ],
  },
  {
    id: 'office',
    pattern: word('administra|asistente|secretari|auxiliar|oficina|gerencia|back\\s?office'),
    stories: ['problems', 'teamwork'],
    cases: [
      {
        id: 'office-all-today',
        question: 'Tres personas te piden algo «para hoy» y no llegas con todo. ¿Qué haces?',
        points: [
          'Preguntas para cuándo lo necesitan de verdad',
          'Cómo decides el orden',
          'Qué les dices a quienes van a esperar',
        ],
        avoid: 'Decirles que sí a todos.',
      },
      {
        id: 'office-urgent-payment',
        question: 'Te piden por correo un pago urgente y algo no te cuadra. ¿Qué haces?',
        points: [
          'Confirmas por otro medio con quien lo pidió',
          'Qué revisas de los datos del pago',
          'A quién le avisas si parece un engaño',
        ],
        avoid: 'Pagar rápido porque dice urgente.',
      },
    ],
  },
]

export const anyRole = {
  id: 'any',
  stories: ['teamwork', 'learning'],
  cases: [
    {
      id: 'any-unknown-task',
      question: 'Tu jefe te pide para hoy algo que no sabes hacer. ¿Qué haces?',
      points: [
        'Dices pronto qué parte no sabes',
        'Dónde o con quién lo aprendes rápido',
        'Qué puedes entregar hoy',
      ],
      avoid: 'Decir que sí y avisar al final que no pudiste.',
    },
    {
      id: 'any-missing-part',
      question: 'Alguien del equipo no hizo su parte y la entrega es mañana. ¿Qué haces?',
      points: [
        'Hablas con esa persona primero',
        'Cómo se reparten lo que falta',
        'Cuándo le avisas a tu jefe',
      ],
      avoid: 'Hacerlo todo y quejarte después.',
    },
  ],
}

/** The first family that matches wins, so "Supervisor de ventas" practices leading. */
export function roleFamily(title) {
  return families.find(({ pattern }) => pattern.test(title ?? '')) ?? anyRole
}

const internship = word(
  'practicante|(?<!buenas\\s+)pr[aá]cticas(?!\\p{L})|pasant|becari|intern(?:ship)?(?!\\p{L})',
)
// In Peru a "practicante profesional" already finished the degree, so exams do not apply.
const graduate = /(?<!pre[-\s]?)profesional/iu

/** 'student', 'graduate' or null when the job is not an internship. */
export function internKind(title) {
  if (!internship.test(title ?? '')) return null
  return graduate.test(title) ? 'graduate' : 'student'
}
