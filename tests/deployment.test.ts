// @vitest-environment node

import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { execPath } from 'node:process'
import { fileURLToPath, URL } from 'node:url'
import { resolveConfig } from 'vite'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

let fixture: string

beforeEach(() => {
  fixture = mkdtempSync(join(tmpdir(), 'jdf-deployment-test-'))
})

afterEach(() => {
  vi.unstubAllEnvs()
  rmSync(fixture, { recursive: true, force: true })
})

describe('ambientes de build do Cloudflare Pages', () => {
  it.each([
    { branch: 'main', expected: 'jdf-ficticio' },
    { branch: 'revisao/ci', expected: undefined },
    { branch: undefined, expected: undefined },
  ])('resolve a configuração Web na branch $branch', async ({ branch, expected }) => {
    vi.stubEnv('CF_PAGES', '1')
    vi.stubEnv('CF_PAGES_BRANCH', branch)
    vi.stubEnv('VITE_FIREBASE_PROJECT_ID', 'jdf-ficticio')

    const config = await resolveConfig({ envDir: fixture }, 'build', 'production', 'production')

    expect(config.env.VITE_FIREBASE_PROJECT_ID).toBe(expected)
  })
})

describe('validação dos arquivos de publicação', () => {
  const validator = fileURLToPath(new URL('../scripts/verify-build.js', import.meta.url))

  beforeEach(() => {
    mkdirSync(join(fixture, 'dist', 'assets'), { recursive: true })
    writeFileSync(join(fixture, 'dist', 'index.html'), [
      '<script type="module" src="/assets/index-Qwerty12.js"></script>',
      '<link rel="stylesheet" href="/assets/index-Asdfgh34.css">',
      '<link rel="icon" type="image/webp" href="/favicon.webp">',
    ].join('\n'))
    writeFileSync(join(fixture, 'dist', '_headers'), '/*\n  X-Content-Type-Options: nosniff\n')
    writeFileSync(join(fixture, 'dist', 'assets', 'index-Qwerty12.js'), 'export {}')
    writeFileSync(join(fixture, 'dist', 'assets', 'index-Asdfgh34.css'), 'body {}')
    writeFileSync(join(fixture, 'dist', 'favicon.webp'), 'favicon')
  })

  it('aceita um build completo', () => {
    const result = spawnSync(execPath, [validator], { cwd: fixture, encoding: 'utf8' })

    expect(result.status, result.stderr).toBe(0)
  })

  it('rejeita um asset referenciado que está ausente', () => {
    rmSync(join(fixture, 'dist', 'assets', 'index-Qwerty12.js'))

    const result = spawnSync(execPath, [validator], { cwd: fixture, encoding: 'utf8' })

    expect(result.status).toBe(1)
    expect(result.stderr).toContain('index-Qwerty12.js')
  })

  it('rejeita um arquivo de variáveis do Cloudflare no build', () => {
    writeFileSync(join(fixture, 'dist', '.dev.vars.preview'), 'EXEMPLO=ficticio')

    const result = spawnSync(execPath, [validator], { cwd: fixture, encoding: 'utf8' })

    expect(result.status).toBe(1)
    expect(result.stderr).toContain('O build contém um arquivo de ambiente ou credencial.')
  })
})
