import { randomUUID } from 'node:crypto'
import { deleteApp, getApps } from 'firebase/app'
import { confirmPasswordReset, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut } from 'firebase/auth'
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest'
import { getFirebaseAuth } from '@/lib/firebase'
import { adminAuthService } from '@/modules/admin-auth/admin-auth-service'
import { createAdminSession } from '@/modules/admin-auth/admin-session'
import { adminRecord, authPort, host, projectId, rulesSuite } from './rules-fixtures'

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
