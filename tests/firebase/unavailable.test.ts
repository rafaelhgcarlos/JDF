import { createServer } from 'node:net'
import { deleteApp, getApps } from 'firebase/app'
import { signInWithEmailAndPassword } from 'firebase/auth'
import { doc, getDocFromServer } from 'firebase/firestore'
import { expect, it, vi } from 'vitest'
import { describeFirebaseAuthError, FIRESTORE_COLLECTIONS, getFirebaseAuth, getFirebaseFirestore, PUBLIC_SETTINGS_ID } from '@/lib/firebase'

it('falha com segurança quando os emuladores estão indisponíveis', async () => {
  // Portas reservadas em loopback que encerram todas as conexões, sem depender de portas livres fixas.
  let authConnections = 0
  let firestoreConnections = 0
  const authEndpoint = createServer((socket) => {
    authConnections += 1
    socket.destroy()
  })
  const firestoreEndpoint = createServer((socket) => {
    firestoreConnections += 1
    socket.destroy()
  })
  const host = '127.0.0.1'

  try {
    const [authPort, firestorePort] = await Promise.all([authEndpoint, firestoreEndpoint].map(async (server) => {
      await new Promise<void>((resolve, reject) => {
        server.once('error', reject)
        server.listen(0, host, resolve)
      })
      const address = server.address()
      if (!address || typeof address === 'string') throw new Error('Não foi possível reservar uma porta local.')
      return address.port
    }))

    vi.stubEnv('VITE_USE_FIREBASE_EMULATORS', 'true')
    vi.stubEnv('VITE_FIREBASE_EMULATOR_HOST', host)
    vi.stubEnv('VITE_FIREBASE_AUTH_EMULATOR_PORT', String(authPort))
    vi.stubEnv('VITE_FIREBASE_FIRESTORE_EMULATOR_PORT', String(firestorePort))

    const auth = getFirebaseAuth()
    const database = getFirebaseFirestore()
    expect(auth.app.options.projectId).toBe('demo-jdf')
    expect(auth.emulatorConfig).toMatchObject({ host, port: authPort })
    await expect(signInWithEmailAndPassword(auth, 'operador@jdf.example.test', 'senha-ficticia').catch(describeFirebaseAuthError)).resolves
      .toMatchObject({ code: 'auth/network-request-failed' })

    await expect(getDocFromServer(doc(database, FIRESTORE_COLLECTIONS.SETTINGS, PUBLIC_SETTINGS_ID))).rejects
      .toMatchObject({ code: 'unavailable' })
    expect(authConnections).toBeGreaterThan(0)
    expect(firestoreConnections).toBeGreaterThan(0)
  } finally {
    await Promise.all(getApps().filter(({ name }) => name === 'jdf').map(deleteApp))
    await Promise.all([authEndpoint, firestoreEndpoint].map((server) => new Promise<void>((resolve) => server.close(() => resolve()))))
    vi.unstubAllEnvs()
  }
})
