/**
 * Shows what a practice looks like before writing anything. The model is only named while on,
 * and its comment is one it really wrote for this answer.
 */
export function HomeExample({ comments }: { comments: boolean }) {
  return (
    <section className="band home-side" aria-label="Ejemplo de una entrevista">
      <p>Ejemplo: entrevista para practicante de datos</p>
      <h2>Tu jefe ya presentó un número de tu reporte y descubres que está mal. ¿Qué haces?</h2>
      <div className="bubble mine">
        <strong>Tu respuesta</strong>
        <p>Le aviso apenas me doy cuenta y le mando el número corregido.</p>
      </div>
      <div className="bubble reply">
        <strong>{comments ? 'Comentario de la IA' : 'Lo que faltó'}</strong>
        {comments ? (
          <>
            <p>
              Mencionaste que le avisas y envías el número corregido, lo cual es bueno. Sin embargo,
              no comentaste qué hiciste para encontrar el error o qué harías diferente la próxima
              vez.
            </p>
            <p className="follow-up">¿Qué pasos tomaste para descubrir de dónde salió ese error?</p>
          </>
        ) : (
          <p>
            Cómo encuentras de dónde salió el error y qué revisas la próxima vez antes de enviar.
          </p>
        )}
      </div>
    </section>
  )
}
