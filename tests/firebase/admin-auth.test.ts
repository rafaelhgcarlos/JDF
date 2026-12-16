import { randomUUID } from 'node:crypto'
import { deleteApp, getApps } from 'firebase/app'
import { confirmPasswordReset, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut } from 'firebase/auth'
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest'
import { getFirebaseAuth } from '@/lib/firebase'
import { adminAuthService } from '@/modules/admin-auth/admin-auth-service'
import { createAdminSession } from '@/modules/admin-auth/admin-session'
import { onRequest } from '../../functions/api/images'
import { adminRecord, authPort, firestorePort, host, projectId, rulesSuite } from './rules-fixtures'

const suite = rulesSuite()
const password = 'senha-apenas-emulador'
let stop: (() => void) | undefined

beforeAll(() => {
  vi.stubEnv('VITE_USE_FIREBASE_EMULATORS', 'true')
  vi.stubEnv('VITE_FIREBASE_EMULATOR_HOST', host)
  vi.stubEnv('VITE_FIREBASE_AUTH_EMULATOR_PORT', String(authPort))
  vi.stubEnv('VITE_FIREBASE_FIRESTORE_EMULATOR_PORT', '8080')
})

afterEach(async () => {
  stop?.()
  stop = undefined
  await signOut(getFirebaseAuth())
})

afterAll(async () => {
  try {
    if (getApps().some(({ name }) => name === 'jdf')) {
      const response = await fetch(`http://${host}:${authPort}/emulator/v1/projects/${projectId}/accounts`, { method: 'DELETE' })
      if (!response.ok) throw new Error(`Falha ao limpar as contas fictícias: ${response.status}`)
    }
  } finally {
    await Promise.all(getApps().filter(({ name }) => name === 'jdf').map(deleteApp))
    vi.unstubAllEnvs()
  }
})

async function account() {
  const email = `admin-${randomUUID()}@jdf.example.test`
  const { user } = await createUserWithEmailAndPassword(getFirebaseAuth(), email, password)
  return { uid: user.uid, email }
}

it('restaura a conta ativa, observa a revogação e encerra a sessão no Auth', async () => {
  const { uid } = await account()
  await suite.seed({ [`admins/${uid}`]: adminRecord })
  const session = createAdminSession()
  stop = session.start()

  await vi.waitFor(() => expect(session.getState()).toMatchObject({ kind: 'authorized', identity: { uid } }), 5000)
  await suite.seed({ [`admins/${uid}`]: { ...adminRecord, active: false } })
  await vi.waitFor(() => expect(session.getState().kind).toBe('denied'), 5000)
  await vi.waitFor(() => expect(getFirebaseAuth().currentUser).toBeNull())
})

it.each([
  ['conta comum sem documento', null],
  ['conta desativada', { ...adminRecord, active: false }],
  ['papel desconhecido', { ...adminRecord, role: 'EDITOR' }],
  ['estado inválido', { ...adminRecord, active: 'true' }],
] as const)('recusa %s e limpa o Firebase Auth', async (_profile, record) => {
  const { uid } = await account()
  if (record) await suite.seed({ [`admins/${uid}`]: record })
  const session = createAdminSession()
  stop = session.start()

  await vi.waitFor(() => expect(session.getState().kind).toBe('denied'), 5000)
  await vi.waitFor(() => expect(getFirebaseAuth().currentUser).toBeNull())
})

it('envia recuperação ao emulador, aceita o código e oferece a mesma resposta para conta ausente', async () => {
  const { email } = await account()
  const auth = getFirebaseAuth()
  await auth.signOut()
  await expect(adminAuthService.recover(email)).resolves.toBeUndefined()
  await expect(adminAuthService.recover('ausente@jdf.example.test')).resolves.toBeUndefined()

  const response = await fetch(`http://${host}:${authPort}/emulator/v1/projects/${projectId}/oobCodes`)
  expect(response.ok).toBe(true)
  const { oobCodes } = await response.json() as { oobCodes: { email: string; oobCode: string }[] }
  const code = oobCodes.find((entry) => entry.email === email)?.oobCode
  if (!code) throw new Error('O emulador não gerou um código de recuperação para a conta fictícia.')
  const newPassword = 'nova-senha-apenas-emulador'
  await confirmPasswordReset(auth, code, newPassword)
  await expect(signInWithEmailAndPassword(auth, email, password)).rejects.toMatchObject({ code: expect.stringMatching(/auth\/(wrong-password|invalid-credential)/) })
  await expect(signInWithEmailAndPassword(auth, email, newPassword)).resolves.toMatchObject({ user: { email } })
})

it('usa a sessão do Auth e persiste criação, troca e remoção pela API REST do Firestore', async () => {
  const { uid } = await account()
  const token = await getFirebaseAuth().currentUser!.getIdToken()
  const requestFetch = globalThis.fetch
  const deleted: string[] = []
  const env = { FIREBASE_PROJECT_ID: projectId, FIREBASE_WEB_API_KEY: 'fake-api-key', IMAGEKIT_PRIVATE_KEY: 'fake-imagekit-key' }
  let uploadCount = 0
  const meta = (fileId: string) => ({ fileId, url: `https://ik.example/${fileId}.png`, alt: 'Foto de teste', width: 1, height: 1 })
  const fakeFetch = vi.fn(async (input: string, options?: RequestInit) => {
    const url = new URL(input)
    const path = url.pathname + url.search
    if (url.hostname === 'identitytoolkit.googleapis.com') return requestFetch(`http://${host}:${authPort}/${url.hostname}${path}`, options)
    if (url.hostname === 'firestore.googleapis.com') return requestFetch(`http://${host}:${firestorePort}${path}`, options)
    if (url.hostname === 'upload.imagekit.io') {
      expect(options?.body).toBeInstanceOf(FormData)
      expect((options?.body as FormData).get('folder')).toBe(`/jdf/design-system/portfolio/${uid}`)
      return Response.json(meta('foto-' + ++uploadCount))
    }
    if (url.hostname === 'api.imagekit.io' && url.pathname.endsWith('/details')) {
      return Response.json({ filePath: `/jdf/design-system/portfolio/${uid}/teste.png` })
    }
    if (url.hostname === 'api.imagekit.io' && options?.method === 'DELETE') {
      deleted.push(url.pathname.split('/').at(-1)!)
      return new Response(null, { status: 204 })
    }
    throw new Error('Destino inesperado no teste local.')
  })
  function call(method: 'GET' | 'POST' | 'DELETE', fileId = '') {
    const form = new FormData()
    const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a214AAAAASUVORK5CYII=', 'base64')
    form.set('file', new File([png], 'teste.png', { type: 'image/png' }))
    form.set('alt', 'Foto de teste')
    return onRequest({ env, request: new Request('https://jdf.example/api/images?folder=portfolio', {
      method, headers: { Authorization: 'Bearer ' + token, 'X-Image-Id': fileId }, body: method === 'POST' ? form : undefined,
    }) })
  }
  vi.stubGlobal('fetch', fakeFetch)
  try {
    expect((await call('POST')).status).toBe(403)
    expect(uploadCount).toBe(0)
    await suite.seed({ [`admins/${uid}`]: adminRecord })
    expect(await (await call('GET')).json()).toBeNull()
    expect(await (await call('POST')).json()).toEqual(meta('foto-1'))
    expect(await (await call('POST', 'foto-1')).json()).toEqual(meta('foto-2'))
    expect(await (await call('GET')).json()).toEqual(meta('foto-2'))
    expect((await call('DELETE', 'foto-1')).status).toBe(409)
    expect(deleted).toEqual(['foto-1'])
    expect((await call('DELETE', 'foto-2')).status).toBe(200)
    expect(await (await call('GET')).json()).toBeNull()
    expect(deleted).toEqual(['foto-1', 'foto-2'])
  } finally {
    vi.unstubAllGlobals()
  }
})
