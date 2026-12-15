import { spawnSync } from 'node:child_process'
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, renameSync, rmSync } from 'node:fs'
import { join, resolve } from 'node:path'
import process from 'node:process'

const root = resolve(import.meta.dirname, '..')
const storage = join(root, '.firebase')
const destination = join(storage, 'emulator-data')
const firebaseCli = join(root, 'node_modules', 'firebase-tools', 'lib', 'bin', 'firebase.js')
const snapshotFiles = [
  'firebase-export-metadata.json',
  'auth_export/accounts.json',
  'auth_export/config.json',
  'firestore_export/firestore_export.overall_export_metadata',
]

function hasSnapshot(directory) {
  return snapshotFiles.every((file) => existsSync(join(directory, file)))
}

function stagingFolders() {
  return readdirSync(root, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && /^firebase-export-\d+[a-zA-Z0-9]+$/.test(entry.name))
    .map((entry) => join(root, entry.name))
}

function createSnapshot(staging) {
  const before = new Set(stagingFolders())
  const requested = join(staging, 'cli')
  const result = spawnSync(process.execPath, [firebaseCli, 'emulators:export', '--project', 'demo-jdf', requested], {
    cwd: root,
    encoding: 'utf8',
  })
  if (result.error) throw result.error
  if (result.status === 0 && hasSnapshot(requested)) {
    process.stdout.write(result.stdout)
    return requested
  }

  // No Windows, o hub pode concluir a gravação e falhar no rename. Use apenas um snapshot novo e completo.
  if (process.platform === 'win32' && `${result.stdout}\n${result.stderr}`.includes('Export request failed')) {
    const recovered = stagingFolders().filter((folder) => !before.has(folder) && hasSnapshot(folder))
    if (recovered.length === 1) {
      process.stdout.write('A CLI gerou o snapshot, mas falhou ao movê-lo. Recuperando a cópia completa.\n')
      return recovered[0]
    }
  }
  process.stdout.write(result.stdout ?? '')
  process.stderr.write(result.stderr ?? '')
  throw new Error('Não foi possível concluir o snapshot de Auth e Firestore. Confira se os emuladores de demo-jdf estão ativos.')
}

function exportEmulators() {
  const args = process.argv.slice(2)
  if (args.some((argument) => argument !== '--force')) {
    throw new Error('Use npm run emulators:export ou npm run emulators:export -- --force.')
  }

  const replace = args.includes('--force')
  if (existsSync(destination) && !replace) {
    throw new Error('Já existe um export em .firebase/emulator-data. Use npm run emulators:export -- --force para substituí-lo.')
  }
  mkdirSync(storage, { recursive: true })
  const staging = mkdtempSync(join(storage, 'jdf-export-'))
  const prepared = join(staging, 'prepared')
  const previous = join(staging, 'previous')
  let published = false

  try {
    const snapshot = createSnapshot(staging)
    cpSync(snapshot, prepared, { recursive: true })

    if (existsSync(destination)) {
      if (!replace) throw new Error('Outra exportação ocupou o destino. O export anterior foi preservado.')
      renameSync(destination, previous)
    }
    renameSync(prepared, destination)
    published = true
    process.stdout.write('Snapshot de demo-jdf disponível em .firebase/emulator-data.\n')
  } finally {
    if (!published && existsSync(previous) && !existsSync(destination)) renameSync(previous, destination)
    if (published || !existsSync(previous)) rmSync(staging, { recursive: true, force: true })
  }
}

try {
  exportEmulators()
} catch (error) {
  process.stderr.write(`${error instanceof Error ? error.message : 'Falha ao exportar os emuladores.'}\n`)
  process.exitCode = 1
}
