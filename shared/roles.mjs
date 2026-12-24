// Everyday cases for each kind of job, chosen by the words in its title. They are common
// situations, not something the offer says, and the practice shows them that way.

const word = (source) => new RegExp(`(?<!\\p{L})(?:${source})`, 'iu')

const families = [
  {
    id: 'leader',
    pattern: word(
      'jef[ea]|supervis|coordinador|gerente|l[ií]der|encargad|director|administrador(?:a)?\\s+de\\s+tienda|team\\s+lead|manager',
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
        question: 'Tu mejor trabajador empieza a llegar tarde. ¿Cómo lo manejas?',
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
      'desarroll|programador|software|sistemas|backend|frontend|front[-\\s]?end|back[-\\s]?end|full[-\\s]?stack|devops|cloud|developer|tester|qa(?!\\p{L})|web(?!\\p{L})|machine\\s+learning|inteligencia\\s+artificial',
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
    id: 'cashier',
    pattern: word('cajer|caja(?!\\p{L})'),
    stories: ['teamwork', 'learning'],
    cases: [
      {
        id: 'cashier-missing',
        question: 'Cierras caja y te faltan S/ 20. ¿Qué haces?',
        points: [
          'Vuelves a contar y revisas las operaciones del turno',
          'A quién le avisas y cuándo',
          'Qué haces distinto en el siguiente turno',
        ],
        avoid: 'Ponerlos de tu bolsillo y no decir nada.',
      },
      {
        id: 'cashier-discount',
        question:
          'Hay una cola larga y un cliente insiste en un descuento que no existe. ¿Cómo lo manejas?',
        points: [
          'Le explicas con calma por qué no aplica',
          'Qué alternativa le ofreces',
          'Cómo haces para que la cola avance',
        ],
        avoid: 'Darle el descuento para que se vaya.',
      },
    ],
  },
  {
    id: 'food',
    pattern: word('moz[oa](?!\\p{L})|meser|azafat|cociner|barista|bartender|restaurante|cocina'),
    stories: ['teamwork', 'learning'],
    cases: [
      {
        id: 'food-wrong-dish',
        question: 'Llega un plato equivocado a una mesa que ya esperó media hora. ¿Qué haces?',
        points: [
          'Te disculpas y dices cuánto va a demorar',
          'Qué coordinas con la cocina',
          'Qué les ofreces mientras esperan',
        ],
        avoid: 'Echarle la culpa a la cocina delante del cliente.',
      },
      {
        id: 'food-full',
        question: 'El local está lleno y faltó una persona de tu turno. ¿Cómo te organizas?',
        points: [
          'Qué atiendes primero',
          'Cómo te repartes el trabajo con los demás',
          'Qué les dices a los clientes que esperan',
        ],
        avoid: 'Decir que harías todo solo.',
      },
    ],
  },
  {
    id: 'service',
    pattern: word(
      'atenci[oó]n|recepcion|call\\s?center|teleoperador|servicio\\s+al\\s+cliente|counter|customer|anfitri',
    ),
    stories: ['problems', 'teamwork'],
    cases: [
      {
        id: 'service-shouting',
        question: 'Una persona te grita y todavía no entiendes cuál es su problema. ¿Qué haces?',
        points: [
          'La dejas hablar y repites lo que entendiste',
          'Qué solución o plazo le das',
          'Cuándo pides ayuda',
        ],
        avoid: 'Pedirle que se calme y nada más.',
      },
      {
        id: 'service-unknown',
        question: 'Te preguntan algo que no sabes y hay gente esperando. ¿Qué respondes?',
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
      'vend|ventas?(?!\\p{L})|comercial|asesor|promotor|impulsador|telemarketing|sales|account\\s+executive',
    ),
    stories: ['initiative', 'learning'],
    cases: [
      {
        id: 'sales-expensive',
        question: 'Un cliente te dice «está muy caro, lo voy a pensar». ¿Qué le respondes?',
        points: [
          'Preguntas con qué lo está comparando',
          'Qué le muestras que sí le sirve a esa persona',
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
    id: 'warehouse',
    pattern: word(
      'almac[eé]n|log[ií]stic|operari|inventario|despacho|reponedor|producci[oó]n|picking',
    ),
    stories: ['teamwork', 'initiative'],
    cases: [
      {
        id: 'warehouse-count',
        question: 'El sistema dice que hay 50 cajas y tú cuentas 46. ¿Qué haces?',
        points: [
          'Vuelves a contar y buscas en otra ubicación',
          'Qué movimientos revisas',
          'A quién le avisas antes de corregir el sistema',
        ],
        avoid: 'Cambiar el número para que cuadre.',
      },
      {
        id: 'warehouse-safety',
        question: 'Un compañero se salta una regla de seguridad para terminar antes. ¿Qué haces?',
        points: [
          'Se lo dices en ese momento, con respeto',
          'Cuándo lo reportas',
          'Cómo le ayudas a terminar bien',
        ],
        avoid: 'Decir que no es tu problema.',
      },
    ],
  },
  {
    id: 'driver',
    pattern: word('chofer|ch[oó]fer|conductor|repartidor|motorizad|delivery'),
    stories: ['problems', 'teamwork'],
    cases: [
      {
        id: 'driver-late',
        question: 'Vas tarde con una entrega y el cliente te llama molesto. ¿Qué le dices?',
        points: [
          'Le dices dónde estás y a qué hora llegas',
          'Qué coordinas con la empresa',
          'Cómo manejas sin arriesgarte por el apuro',
        ],
        avoid: 'Prometer una hora que no puedes cumplir.',
      },
      {
        id: 'driver-nobody',
        question: 'Llegas con el pedido y nadie lo recibe. ¿Qué haces?',
        points: [
          'Cómo intentas ubicar al cliente',
          'Qué evidencia dejas de que llegaste',
          'Qué haces con el pedido después',
        ],
        avoid: 'Dejarlo en la puerta sin avisar.',
      },
    ],
  },
  {
    id: 'marketing',
    pattern: word(
      'marketing|publicidad|dise[nñ]|community|comunicaci[oó]n|redes\\s+sociales|contenido|audiovisual',
    ),
    stories: ['initiative', 'problems'],
    cases: [
      {
        id: 'marketing-comments',
        question: 'Publicas algo y empiezan a llegar comentarios negativos. ¿Qué haces?',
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
    id: 'teaching',
    pattern: word('docente|profesor|maestr[oa]|tutor|auxiliar\\s+de\\s+educaci[oó]n|teacher'),
    stories: ['communication', 'initiative'],
    cases: [
      {
        id: 'teaching-distracted',
        question: 'Un estudiante no quiere participar y distrae al resto. ¿Qué haces?',
        points: [
          'Cómo te acercas sin exponerlo',
          'Qué averiguas de lo que le pasa',
          'Qué cambias en la clase para incluirlo',
        ],
        avoid: 'Sacarlo del aula como primera opción.',
      },
      {
        id: 'teaching-parent',
        question: 'Un padre reclama por la nota de su hijo. ¿Cómo lo conversas?',
        points: [
          'Lo escuchas y le muestras los trabajos',
          'Explicas cómo se evaluó',
          'Qué plan acuerdan para mejorar',
        ],
        avoid: 'Cambiar la nota para evitar el problema.',
      },
    ],
  },
  {
    id: 'health',
    pattern: word(
      'enfermer|m[eé]dic[oa]|farmac|param[eé]dic|odont[oó]log|psic[oó]log|terapeuta|obstetr|nutricion',
    ),
    stories: ['teamwork', 'problems'],
    cases: [
      {
        id: 'health-waiting',
        question:
          'Un familiar te reclama por la demora mientras atiendes a otra persona. ¿Qué haces?',
        points: [
          'Qué le dices sin dejar de atender',
          'Cómo explicas el orden de atención',
          'A quién le pides apoyo',
        ],
        avoid: 'Ignorarlo hasta terminar.',
      },
      {
        id: 'health-error',
        question: 'Ves un posible error en una indicación de otra persona. ¿Qué haces?',
        points: [
          'Te detienes y verificas antes de seguir',
          'Cómo se lo dices a esa persona',
          'Dónde lo registras',
        ],
        avoid: 'Seguir la indicación para no incomodar.',
      },
    ],
  },
  {
    id: 'security',
    pattern: word('vigilan|segurid|resguardo'),
    stories: ['problems', 'teamwork'],
    cases: [
      {
        id: 'security-access',
        question:
          'Alguien quiere entrar sin identificarse y dice que conoce al gerente. ¿Qué haces?',
        points: [
          'Mantienes la regla con buen trato',
          'Con quién confirmas',
          'Qué anotas de lo que pasó',
        ],
        avoid: 'Dejarlo pasar para no tener problemas.',
      },
      {
        id: 'security-noise',
        question: 'Escuchas un ruido extraño y estás solo en el turno. ¿Qué haces primero?',
        points: [
          'Avisas antes de acercarte',
          'Qué revisas sin ponerte en riesgo',
          'Qué reportas al final',
        ],
        avoid: 'Ir a ver sin avisar a nadie.',
      },
    ],
  },
  {
    id: 'office',
    pattern: word(
      'administra|asistente|secretari|contab|contador|finanz|auxiliar|tesorer|recursos\\s+humanos|rr\\.?\\s?hh|planillas|facturaci[oó]n',
    ),
    stories: ['problems', 'teamwork'],
    cases: [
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

export const everyRole = [...families, anyRole]
