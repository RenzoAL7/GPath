# GrowPath — Ruta para postular

<p align="center">
  <img src="public/gpath-mark.svg" width="96" alt="Logo de GrowPath" />
</p>

<p align="center">
  <strong>Practica tu entrevista con una IA y mira si una oferta es confiable, qué piden y qué te falta.</strong>
</p>

<p align="center">
  <a href="https://growpath.renzoaguilar.dev">Abrir GrowPath</a>
</p>

![Una IA comenta la respuesta de una persona que postula a practicante de datos y le hace una repregunta](docs/entrevista.png)

Es para quien busca prácticas o trabajo en una empresa. Escribe un puesto, como «practicante
de marketing», y practica su entrevista: respondes, una IA te dice qué faltó y te repregunta,
lo intentas otra vez y comparas tus dos respuestas.

Con una oferta, GrowPath también arma una ruta de cinco paradas. Puedes pegar un enlace
HTTPS público o la descripción y, si quieres, agregar tu CV para compararlo. Con dos ofertas
o más, hasta cinco, también te dice qué habilidad te conviene aprender primero. No necesitas
una cuenta.

## Lo más interesante por dentro

- **IA propia, sin GPU.** Gemma 4 E4B corre con llama.cpp en un clúster K3s de 4 núcleos ARM.
  Las respuestas no se envían a un proveedor de IA externo.
- **La IA no decide.** Los requisitos, las señales de estafa y la comparación salen de reglas,
  y cada dato cita la frase de la oferta. La IA solo comenta la entrevista, y la API descarta
  los comentarios que ponen notas, prometen contratación o inventan cifras.
- **Avisa si hay fila.** El modelo lee una respuesta a la vez. La página dice cuántas personas
  hay antes y, si son demasiadas, muestra la guía escrita sin hacerte esperar.
- **Funciona sin la IA.** Si el modelo está apagado, la entrevista sigue con sus guías.
- **El CV no sale del navegador.** Se lee y se compara en la pestaña.

## Qué encontrarás

- Señales de posible estafa, cada una con la frase de la oferta que la respalda.
- El perfil que buscan: carrera, ciclo, idiomas y experiencia, con la cita de cada uno.
- Requisitos técnicos y deseables, también con su cita, además del nivel, la ubicación,
  la modalidad y el salario cuando aparecen en la oferta.
- Qué requisitos técnicos ya cumples y cuáles te faltan, con tu CV o marcándolos a mano.
- Qué destacar al postular y el enlace a la oferta original.
- Al comparar ofertas, cuántas completas con cada habilidad que te falta.
- A cuál de tus ofertas postular primero y cuál dejar para después.
- Un aviso cuando la página dice que la convocatoria ya cerró, con su cita.
- Un simulador de entrevista por puesto o por oferta, con preguntas cada vez más difíciles.
  Las preguntas y las guías salen de reglas; la IA comenta tu primer intento y te hace una
  repregunta.
- Tus dos intentos lado a lado, con lo que agregaste resaltado.

## Inicio rápido

Necesitas Node.js 22.16 o superior y npm.

```bash
npm ci
npm run dev
```

Luego abre http://127.0.0.1:5173. La API se inicia en el puerto 8081.

Para ejecutar la aplicación con contenedores:

```bash
docker compose up --build
```

La versión de contenedores queda disponible en http://127.0.0.1:8080.

## Flujo de uso

1. **Escribe un puesto o pega el enlace de una oferta.** Con un puesto vas directo a la
   entrevista. Si el enlace no se puede abrir, selecciona **¿El enlace no abre? Pega la
   descripción.** De LinkedIn sirven los enlaces de una oferta, de una búsqueda, de tus
   recomendados o de un correo, siempre que apunten a un puesto.
2. **Agrega tu CV, si quieres.** PDF de hasta 2 MB. Sin CV, luego marcas lo que ya
   manejas.
3. **Sigue tu ruta:** ¿es confiable?, lo que piden, lo que te falta, qué destacar y
   postula.
4. **Simula la entrevista.** Hasta cuatro preguntas por vuelta, de menor a mayor
   dificultad. Si el modelo está encendido, una IA comenta tu primer intento y te
   repregunta. No hay notas: ves qué ganó tu segundo intento y qué puedes sumar.
5. **Agrega otra oferta, si quieres.** Desde la segunda ves tu camino: qué aprender primero
   y cuántas ofertas completas con eso.

El CV se compara solo con los requisitos técnicos. La carrera, el ciclo, los idiomas y la
experiencia se muestran con su cita para que los revises tú.

El lector necesita contenido público. Si la página requiere iniciar sesión, bloquea la
lectura o no entrega texto, puedes pegar la descripción manualmente.

## Seguridad y privacidad

El lector de ofertas acepta únicamente URLs HTTPS públicas. Rechaza credenciales en
la URL, hosts locales, redes privadas, puertos no estándar y redirecciones inseguras.
No ejecuta scripts de la página ni usa cookies.

GrowPath no crea cuentas ni almacena el texto de una oferta como historial de usuario.
La respuesta se calcula durante la solicitud y el registro técnico evita guardar la
URL, la descripción enviada o la IP.

El CV se lee en el navegador con PDF.js y se compara con el catálogo de habilidades en
la misma pestaña: no se envía al servidor. Solo queda en memoria la lista de habilidades
con su frase de origen, y se borra al cerrar o recargar la pestaña. Lo único que queda
guardado en el navegador es si elegiste el modo claro u oscuro.

Las respuestas de la entrevista viven en la pestaña. Solo si hay un modelo conectado, tu
primer intento va a la API para comentarlo, junto con el puesto, la pregunta y la frase de la
oferta. No se guarda ni aparece en los registros, y la página lo avisa antes de que respondas.

Las señales de estafa son reglas sobre el texto de la oferta: ayudan a detectar riesgos, pero
su ausencia no garantiza que una oferta sea real.

Para evitar abusos, <code>POST /api/analyze</code> admite 10 análisis por minuto por
cliente, 120 por minuto en total y 8 simultáneos. Al superarlos responde 429 o 503
con <code>Retry-After</code>. La lectura de un enlace tiene un máximo de 20 segundos,
incluidas las redirecciones. Los límites viven en la memoria de cada réplica y se
configuran con las variables de <code>.env.example</code>. Los comentarios de la entrevista
admiten 6 por minuto por cliente y 30 en total.

## API

El endpoint principal es:

```text
POST /api/analyze
```

Envía exactamente una de estas fuentes: <code>url</code> o <code>description</code>.

```json
{
  "targetRole": "other",
  "profile": {
    "level": "junior",
    "skills": []
  },
  "url": "https://empresa.com/carreras/analista-de-datos"
}
```

Para usar texto manual, reemplaza <code>url</code> por <code>description</code>. La
interfaz ya envía el contexto técnico por defecto; no necesitas configurar roles o un
perfil para usarla.

La API responde con requisitos detectados (`technical`, `preferred` y `general`, que reúne
carrera, ciclo, idiomas y experiencia), situaciones del puesto (`situations`), señales de
estafa, evidencias, datos de la oferta, compatibilidad orientativa, limitaciones y la
información necesaria para la guía visible en la interfaz.

También están disponibles:

```text
GET /healthz
GET /readyz
GET /api/release
GET /api/probe
GET /api/interview           Indica si la IA está encendida y cuántas respuestas tiene antes
POST /api/interview/review   Comenta una respuesta de práctica
```

Los endpoints heredados de catálogos de vacantes y archivos de versiones no forman
parte del producto actual.

## Arquitectura

```mermaid
flowchart LR
  persona([Persona]) --> cloudflare[Cloudflare] --> traefik[Traefik]
  subgraph k3s [Clúster K3s en Oracle Cloud]
    traefik --> web[Web: React y Nginx]
    traefik -->|"/api"| api[API: Node.js, 2 copias]
    api --> gemma[Gemma 4 E4B: llama.cpp]
  end
  api -->|"lee la oferta"| oferta([Página pública])
```

La web usa React, TypeScript y Vite, y se sirve con Nginx. La API es Node.js, y es la única que
puede llegar al modelo.

En cada pull request, GitHub Actions valida las pruebas, la compilación, los flujos de
navegador y los contenedores. Al integrar cambios en `main`, publica las imágenes en GHCR y
abre un pull request en [K3s-Cortex](https://github.com/RenzoAL7/K3s-Cortex), el repositorio
que describe el clúster. Cuando se fusiona, Argo CD aplica la versión nueva.

### Dónde está cada cosa

```text
src/
  App.tsx                 Inicio y ruta de cinco paradas de cada oferta
  PathView.tsx            A cuál postular primero y qué aprender
  InterviewView.tsx       Entrevista, segundo intento y comparación
  components.tsx          Piezas compartidas: barra superior, CV, requisitos y paradas
  lib/                    Lectura del CV y textos del resultado
  index.css               Sistema visual, modo claro y oscuro, y diseño responsive
server/
  app.mjs                 Rutas HTTP del analizador y health checks
  analyzer.mjs            Extracción, evidencia y cálculo determinista
  offer-lines.mjs         Frases citables y secciones de la oferta
  general-requirements.mjs  Carrera, ciclo, idiomas y experiencia
  offer-alerts.mjs        Señales de posible estafa
  offer-status.mjs        Aviso de convocatoria cerrada
  interview-coach.mjs     Comentarios del modelo, con límites, cola y revisión
  work-situations.mjs     Situaciones del puesto, como trato con clientes
  public-offer.mjs        Lectura segura de ofertas públicas
  model-assets.mjs        Configuración segura de modelos opcionales
  model-runtime.mjs       Adaptador para un runtime local de inferencia
shared/
  skills.mjs              Catálogo de habilidades técnicas
  path.mjs                Orden de lo que conviene aprender
  decision.mjs            Qué hacer con cada oferta
  interview.mjs           Preguntas de entrevista por niveles
  roles.mjs               Casos comunes de cada tipo de puesto
  progress.mjs            Comparación entre dos intentos
  linkedin.mjs            Enlaces de LinkedIn que apuntan a una oferta
  release.mjs             Metadatos verificables de la compilación
tests/
  *.test.mjs              Pruebas unitarias y de contrato
  e2e/                    Flujos reales en escritorio y móvil
  fixtures/               CV y ofertas inventadas para las pruebas
```

## La IA de la entrevista

En [growpath.renzoaguilar.dev](https://growpath.renzoaguilar.dev), Gemma 4 E4B comenta el primer
intento de cada pregunta y hace una repregunta. Cuando no hay nadie antes, tarda unos 20
segundos.

Lee una respuesta a la vez y, con `--metrics`, le dice a la API cuántas tiene en espera. Con una
o dos antes, la página lo avisa; con más, muestra la guía escrita de una vez.

### Encenderla en tu computadora

La práctica funciona sin el modelo. Para recibir comentarios, la API usa un servidor
[llama.cpp](https://github.com/ggml-org/llama.cpp). Pon esta línea en `.env.local`:

```text
INTERVIEW_MODEL_URL=http://127.0.0.1:8091
```

Luego ejecuta `npm run dev:model`. El comando no descarga nada: busca Gemma 4 E4B en
`~/.cache/growpath-models/`, o donde indique `INTERVIEW_MODEL_PATH`. Se probó con el archivo de
Google `gemma-4-E4B_q4_0-it.gguf` (5.2 GB, y unos 4.8 GB de memoria al usarlo).

### Otros modelos opcionales

El análisis de ofertas no necesita modelos y en producción no usa ninguno. Un despliegue puede
conectar un runtime compatible y configurar sus rutas solo del lado servidor:

```text
MODEL_SOURCE=local
JOBBERT_MODEL_DIR=/models/jobbert-v3
QWEN_MODEL_PATH=/models/qwen3/Qwen3-1.7B-Q4_K_M.gguf
MODEL_RUNTIME_URL=http://model-runtime:8090
```

Los pesos no se versionan en Git ni se incluyen en las imágenes. Incluso con un modelo
conectado, los requisitos, el salario y las evidencias deben estar respaldados por el texto de
la oferta, y el modelo no decide el puntaje final.

## Calidad

```bash
npm test
npm run build
npx playwright install chromium
npm run test:e2e
docker compose config --quiet
```

Las pruebas de navegador cubren el flujo de enlace y texto manual, validaciones, la
comparación de ofertas, la entrevista con y sin modelo, la fila, el modo claro y oscuro, y
tamaños de escritorio y móvil.

## Límites del producto

- El análisis es orientativo; no reemplaza leer la oferta completa ni garantiza una
  contratación.
- Los datos solo se muestran cuando pueden verificarse en el contenido disponible.
- Una oferta protegida por inicio de sesión puede requerir que pegues la descripción.
- Las habilidades técnicas salen de un catálogo de tecnología y datos. En otros rubros verás
  sobre todo el perfil que piden.
- GrowPath no recomienda vacantes, no rastrea usuarios y no afirma conocer todo el
  mercado laboral.

---

Hecho para ayudarte a revisar una oferta con calma antes de decidir postular.
