// @vitest-environment node
import { deleteApp, FirebaseError, getApps } from 'firebase/app'
import { Timestamp } from 'firebase/firestore'
import { afterAll, afterEach, describe, expect, it, vi } from 'vitest'
import { describeFirebaseAuthError, FirebaseConfigurationError, firestoreTimestampToDate, getFirebaseAuth, getFirebaseFirestore } from './index'

afterEach(() => vi.unstubAllEnvs())
afterAll(async () => {
  await Promise.all(getApps().filter(({ name }) => name === 'jdf').map(deleteApp))
})

describe('Cliente Firebase da JDF', () => {
  it('não inicializa o SDK ao importar o módulo ou pedir Auth sem configuração', () => {
    vi.stubEnv('VITE_USE_FIREBASE_EMULATORS', undefined)

    expect(getApps()).toHaveLength(0)
    expect(getFirebaseAuth).toThrow(FirebaseConfigurationError)
    expect(getApps()).toHaveLength(0)
  })

  it('compartilha uma única aplicação e bloqueia alterações de destino na instância ativa', () => {
    vi.stubEnv('VITE_USE_FIREBASE_EMULATORS', 'true')
    vi.stubEnv('VITE_FIREBASE_EMULATOR_HOST', '127.0.0.1')
    vi.stubEnv('VITE_FIREBASE_AUTH_EMULATOR_PORT', '9099')
    vi.stubEnv('VITE_FIREBASE_FIRESTORE_EMULATOR_PORT', '8080')
    const firestore = getFirebaseFirestore()
    const auth = getFirebaseAuth()

    expect(auth.app).toBe(firestore.app)
    expect(auth.app.options.projectId).toBe('demo-jdf')
    expect(auth.emulatorConfig).toMatchObject({ host: '127.0.0.1', port: 9099, protocol: 'http' })
    expect(getApps()).toEqual([auth.app])
    expect(getFirebaseAuth()).toBe(auth)
    expect(getFirebaseFirestore()).toBe(firestore)

    vi.stubEnv('VITE_FIREBASE_FIRESTORE_EMULATOR_PORT', '8180')
    expect(getFirebaseFirestore).toThrow('Recarregue a página')
  })

  it('traduz erros conhecidos sem exibir mensagens brutas do provedor', () => {
    expect(describeFirebaseAuthError(new FirebaseError('auth/invalid-api-key', 'detalhes internos'))).toMatchObject({
      code: 'auth/invalid-api-key',
      message: expect.stringContaining('SDK Web'),
    })
    expect(describeFirebaseAuthError(new FirebaseError('auth/user-not-found', 'detalhes internos')).message)
      .toBe(describeFirebaseAuthError(new FirebaseError('auth/wrong-password', 'detalhes internos')).message)
    expect(describeFirebaseAuthError(new Error('detalhes internos'))).toEqual({
      code: 'auth/unexpected',
      message: 'Não foi possível concluir a autenticação. Tente novamente.',
    })
  })

  it('converte Timestamp e preserva valor pendente como null', () => {
    const date = new Date('2026-01-01T12:00:00Z')
    expect(firestoreTimestampToDate(Timestamp.fromDate(date))).toEqual(date)
    expect(firestoreTimestampToDate(null)).toBeNull()
    expect(firestoreTimestampToDate(undefined)).toBeNull()
  })
})
