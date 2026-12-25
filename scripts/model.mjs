import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'

// Starts the interview model for local work. It only listens on this computer. The weights
// live outside the repository and this script never downloads them.
const model =
  process.env.INTERVIEW_MODEL_PATH ||
  join(homedir(), '.cache/growpath-models/gemma-4-E4B_q4_0-it.gguf')
if (!existsSync(model)) {
  console.error(`No encontramos el modelo en ${model}. Indica otra ruta con INTERVIEW_MODEL_PATH.`)
  process.exit(1)
}
const args = ['-m', model, '--host', '127.0.0.1', '--port', '8091', '-c', '4096', '-np', '1']
// Only counts: how many answers are waiting, never what they say.
args.push('--metrics')
const child = spawn(
  'llama-server',
  // Without thinking first: it doubled the wait and left some answers empty. Without the
  // memory cache, answers from other people are not kept around.
  [...args, '--jinja', '--reasoning-budget', '0', '--no-slots', '--no-webui', '--cache-ram', '0'],
  { stdio: 'inherit' },
)
child.on('error', () => {
  console.error('No encontramos llama-server. Instálalo con: brew install llama.cpp')
  process.exitCode = 1
})
child.on('exit', (code) => (process.exitCode = code ?? 0))
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => child.kill(signal))
