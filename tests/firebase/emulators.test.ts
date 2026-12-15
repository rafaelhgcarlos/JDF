import { deleteApp, getApps } from 'firebase/app'
import { createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut } from 'firebase/auth'
import { collection, deleteDoc, doc, getDoc, getDocFromServer, getDocs, serverTimestamp, setDoc, Timestamp, updateDoc } from 'firebase/firestore'
import { assertFails, initializeTestEnvironment } from '@firebase/rules-unit-testing'
import type { RulesTestEnvironment } from '@firebase/rules-unit-testing'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { FIREBASE_DEMO_PROJECT_ID } from '@/config/env'
import { CONTENT_STATUS, FIRESTORE_COLLECTIONS, firestoreTimestampToDate, getFirebaseAuth, getFirebaseFirestore } from '@/lib/firebase'

const projectId = FIREBASE_DEMO_PROJECT_ID
const host = '127.0.0.1'
const authPort = 9099
const firestorePort = 8080
const fixtureId = 'servico-ficticio'
const fixtureData = { name: 'Serviço fictício para a suíte', status: CONTENT_STATUS.DRAFT }

let environment: RulesTestEnvironment | undefined

function rulesEnvironment() {
  if (!environment) throw new Error('O ambiente de regras da JDF não foi inicializado.')
  return environment
}

async function clearFixtures(env: RulesTestEnvironment) {
  await env.clearFirestore()
  const accounts = await fetch(`http://${host}:${authPort}/emulator/v1/projects/${projectId}/accounts`, { method: 'DELETE' })
  if (!accounts.ok) throw new Error(`O emulador de Auth recusou a limpeza com HTTP ${accounts.status}.`)
}

async function seedService() {
  await rulesEnvironment().withSecurityRulesDisabled(async (context) => {
    const ref = doc(context.firestore(), FIRESTORE_COLLECTIONS.SERVICES, fixtureId)
    await setDoc(ref, {
      ...fixtureData,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
  })
}

beforeAll(async () => {
  if (
    process.env.GCLOUD_PROJECT !== projectId ||
    process.env.FIREBASE_AUTH_EMULATOR_HOST !== `${host}:${authPort}` ||
    process.env.FIRESTORE_EMULATOR_HOST !== `${host}:${firestorePort}`
  ) {
    throw new Error('Use npm run test:firebase com os emuladores locais do projeto demo-jdf.')
  }

  vi.stubEnv('VITE_USE_FIREBASE_EMULATORS', 'true')
  vi.stubEnv('VITE_FIREBASE_EMULATOR_HOST', host)
  vi.stubEnv('VITE_FIREBASE_AUTH_EMULATOR_PORT', String(authPort))
  vi.stubEnv('VITE_FIREBASE_FIRESTORE_EMULATOR_PORT', String(firestorePort))

  environment = await initializeTestEnvironment({ projectId, firestore: { host, port: firestorePort } })
})

beforeEach(async () => {
  await signOut(getFirebaseAuth())
  await clearFixtures(rulesEnvironment())
})

afterAll(async () => {
  try {
    if (environment) await clearFixtures(environment)
  } finally {
    await environment?.cleanup()
    await Promise.all(getApps().filter(({ name }) => name === 'jdf').map(deleteApp))
    vi.unstubAllEnvs()
  }
})

describe('Firebase Emulator Suite da JDF', () => {
  it('grava e lê a fixture com timestamps do servidor no contexto privilegiado dos testes', async () => {
    await seedService()

    await rulesEnvironment().withSecurityRulesDisabled(async (context) => {
      const snapshot = await getDoc(doc(context.firestore(), FIRESTORE_COLLECTIONS.SERVICES, fixtureId))
      expect(snapshot.id).toBe(fixtureId)
      expect(snapshot.data()).toMatchObject({
        ...fixtureData,
        createdAt: expect.any(Timestamp),
        updatedAt: expect.any(Timestamp),
      })
      expect(firestoreTimestampToDate(snapshot.data()?.createdAt)).toBeInstanceOf(Date)
    })
  })

  it.each(['visitante', 'usuário autenticado'] as const)('bloqueia leitura e gravação para %s', async (role) => {
    await seedService()
    const env = rulesEnvironment()
    const context = role === 'visitante' ? env.unauthenticatedContext() : env.authenticatedContext('usuario-fixture')
    const database = context.firestore()
    const services = collection(database, FIRESTORE_COLLECTIONS.SERVICES)
    const existing = doc(services, fixtureId)

    await assertFails(getDoc(existing))
    await assertFails(getDocs(services))
    await assertFails(setDoc(doc(services, 'nova-fixture'), fixtureData))
    await assertFails(updateDoc(existing, { status: CONTENT_STATUS.PUBLISHED }))
    await assertFails(deleteDoc(existing))
  })

  it('autentica uma conta fictícia por senha e mantém as regras fechadas no cliente da JDF', async () => {
    await seedService()
    const auth = getFirebaseAuth()
    const email = 'operador@jdf.example.test'
    const password = 'senha-somente-emulador'
    expect(auth.app.options.projectId).toBe(projectId)
    expect(auth.emulatorConfig).toMatchObject({ host, port: authPort })

    const registered = await createUserWithEmailAndPassword(auth, email, password)
    const { uid } = registered.user
    await signOut(auth)
    const session = await signInWithEmailAndPassword(auth, email, password)
    expect(session.user.uid).toBe(uid)

    const database = getFirebaseFirestore()
    expect(database.app).toBe(auth.app)
    await assertFails(getDocFromServer(doc(database, FIRESTORE_COLLECTIONS.SERVICES, fixtureId)))
  })
})
