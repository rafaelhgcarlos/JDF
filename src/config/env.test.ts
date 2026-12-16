import { describe, expect, it } from 'vitest'
import { FirebaseConfigurationError, readFirebaseConfig } from './env'

const cloud = {
  VITE_USE_FIREBASE_EMULATORS: 'false',
  VITE_FIREBASE_API_KEY: `AIza${'x'.repeat(35)}`,
  VITE_FIREBASE_AUTH_DOMAIN: 'jdf-config-qa.example.test',
  VITE_FIREBASE_PROJECT_ID: 'jdf-config-qa',
  VITE_FIREBASE_MESSAGING_SENDER_ID: '1234567890',
  VITE_FIREBASE_APP_ID: '1:1234567890:web:abcd1234',
}

describe('Configuração do Firebase', () => {
  it('usa o projeto demo e as portas padrão mesmo com dados Web presentes', () => {
    const configuration = readFirebaseConfig({ ...cloud, VITE_USE_FIREBASE_EMULATORS: ' true ' }, 'development')

    expect(configuration).toMatchObject({
      mode: 'emulator',
      options: { projectId: 'demo-jdf', apiKey: 'demo-jdf-api-key' },
      host: '127.0.0.1',
      authPort: 9099,
      firestorePort: 8080,
    })
  })

  it('allows explicit real Firebase config in development and production', () => {
    expect(readFirebaseConfig(cloud, 'development')).toMatchObject({
      mode: 'cloud',
      options: { projectId: 'jdf-config-qa', appId: '1:1234567890:web:abcd1234' },
    })
    expect(readFirebaseConfig({ ...cloud, VITE_USE_FIREBASE_EMULATORS: ' FALSE ' }, 'production')).toMatchObject({
      mode: 'cloud',
      options: { projectId: 'jdf-config-qa', appId: '1:1234567890:web:abcd1234' },
    })
    expect(() => readFirebaseConfig({ ...cloud, VITE_USE_FIREBASE_EMULATORS: undefined }, 'development'))
      .toThrow('true para emuladores ou false para o Firebase real em desenvolvimento')
    expect(() => readFirebaseConfig(cloud, 'test')).toThrow('true para manter os testes isolados nos emuladores')
  })

  it('identifica configurações ausentes sem mostrar os valores recebidos', () => {
    expect(() => readFirebaseConfig({}, 'development')).toThrow(FirebaseConfigurationError)
    expect(() => readFirebaseConfig({ VITE_USE_FIREBASE_EMULATORS: 'false' }, 'production'))
      .toThrow(/VITE_FIREBASE_API_KEY.*VITE_FIREBASE_AUTH_DOMAIN.*VITE_FIREBASE_PROJECT_ID.*VITE_FIREBASE_MESSAGING_SENDER_ID.*VITE_FIREBASE_APP_ID/)
    expect(() => readFirebaseConfig({ ...cloud, VITE_USE_FIREBASE_EMULATORS: undefined }, 'production'))
      .toThrow('VITE_USE_FIREBASE_EMULATORS=false')
  })

  it('rejeita booleanos ambíguos, um projeto fictício em produção e o uso dos emuladores no build', () => {
    expect(() => readFirebaseConfig({ VITE_USE_FIREBASE_EMULATORS: '1' }, 'test')).toThrow('Use true ou false.')
    expect(() => readFirebaseConfig({ ...cloud, VITE_FIREBASE_PROJECT_ID: 'demo-jdf' }, 'production')).toThrow('VITE_FIREBASE_PROJECT_ID')
    expect(() => readFirebaseConfig({ ...cloud, VITE_FIREBASE_API_KEY: 'valor-inválido' }, 'production')).toThrow('VITE_FIREBASE_API_KEY')
    expect(() => readFirebaseConfig({ VITE_USE_FIREBASE_EMULATORS: 'true' }, 'production')).toThrow('O build de produção não pode usar emuladores.')
  })

  it('valida o host e converte as portas decimais no ambiente de teste', () => {
    expect(readFirebaseConfig({
      VITE_USE_FIREBASE_EMULATORS: 'true',
      VITE_FIREBASE_EMULATOR_HOST: ' localhost ',
      VITE_FIREBASE_AUTH_EMULATOR_PORT: ' 9199 ',
      VITE_FIREBASE_FIRESTORE_EMULATOR_PORT: '8180',
    }, 'test')).toMatchObject({ host: '127.0.0.1', authPort: 9199, firestorePort: 8180 })

    expect(() => readFirebaseConfig({
      VITE_USE_FIREBASE_EMULATORS: 'true',
      VITE_FIREBASE_EMULATOR_HOST: 'firebase.example.test',
    }, 'test')).toThrow('VITE_FIREBASE_EMULATOR_HOST')

    expect(() => readFirebaseConfig({
      VITE_USE_FIREBASE_EMULATORS: 'true',
      VITE_FIREBASE_AUTH_EMULATOR_PORT: '8080',
    }, 'test')).toThrow('portas distintas')
  })

  it.each(['0', '-1', '65536', '8080.5', '1e4', 'porta'])('rejeita a porta inválida %s', (port) => {
    expect(() => readFirebaseConfig({
      VITE_USE_FIREBASE_EMULATORS: 'true',
      VITE_FIREBASE_FIRESTORE_EMULATOR_PORT: port,
    }, 'test')).toThrow('VITE_FIREBASE_FIRESTORE_EMULATOR_PORT')
  })
})
