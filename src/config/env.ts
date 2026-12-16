import type { FirebaseOptions } from 'firebase/app'
import { z } from 'zod'

export const FIREBASE_DEMO_PROJECT_ID = 'demo-jdf'

type Runtime = 'development' | 'test' | 'production'

export type FirebaseEmulatorConfig = {
  mode: 'emulator'
  options: FirebaseOptions
  host: '127.0.0.1'
  authPort: number
  firestorePort: number
}

type FirebaseCloudConfig = {
  mode: 'cloud'
  options: FirebaseOptions
}

function trimEnv(value: unknown) {
  return typeof value === 'string' ? value.trim() || undefined : value
}

const modeSchema = z.object({
  VITE_USE_FIREBASE_EMULATORS: z.preprocess(
    (value) => typeof value === 'string' ? trimEnv(value.toLowerCase()) : value,
    z.enum(['true', 'false'], { error: 'Use true ou false.' }).optional().transform((value) => {
      if (value === undefined) return undefined
      return value === 'true'
    }),
  ),
})

function port(defaultPort: number) {
  const message = 'Use uma porta inteira entre 1 e 65535.'
  return z.preprocess(trimEnv, z.string({ error: message })
    .regex(/^\d+$/, message)
    .transform(Number)
    .pipe(z.int({ error: message }).min(1, message).max(65535, message))
    .optional()
    .transform((value) => value ?? defaultPort))
}

const emulatorSchema = z.object({
  VITE_FIREBASE_EMULATOR_HOST: z.preprocess(
    trimEnv,
    z.enum(['127.0.0.1', 'localhost'], { error: 'Use 127.0.0.1 ou localhost.' }).optional(),
  ),
  VITE_FIREBASE_AUTH_EMULATOR_PORT: port(9099),
  VITE_FIREBASE_FIRESTORE_EMULATOR_PORT: port(8080),
})

function requiredWebValue(format: RegExp, invalidMessage: string) {
  return z.preprocess(trimEnv, z.string({ error: 'Campo obrigatório na configuração Web.' }).regex(format, invalidMessage))
}

const cloudSchema = z.object({
  VITE_FIREBASE_API_KEY: requiredWebValue(/^AIza[A-Za-z0-9_-]{35}$/, 'Use a chave do SDK Web exibida no Firebase Console.'),
  VITE_FIREBASE_AUTH_DOMAIN: requiredWebValue(
    /^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/i,
    'Informe o domínio de autenticação sem protocolo, porta ou caminho.',
  ),
  VITE_FIREBASE_PROJECT_ID: requiredWebValue(
    /^(?!demo-)[a-z][a-z0-9-]{4,28}[a-z0-9]$/,
    'Use o ID de um projeto Firebase real, com 6 a 30 caracteres.',
  ),
  VITE_FIREBASE_MESSAGING_SENDER_ID: requiredWebValue(/^\d+$/, 'Use o identificador numérico do SDK Web.'),
  VITE_FIREBASE_APP_ID: requiredWebValue(/^1:\d+:web:[a-z0-9]+$/i, 'Use o ID da aplicação Web do Firebase.'),
})

export class FirebaseConfigurationError extends Error {
  readonly code = 'firebase/configuration'

  constructor(message: string) {
    super(message)
    this.name = 'FirebaseConfigurationError'
  }
}

function validate<S extends z.ZodType>(schema: S, source: unknown): z.output<S> {
  const result = schema.safeParse(source)
  if (result.success) return result.data

  const details = result.error.issues.map(({ path, message }) => `${path.join('.') || 'Variáveis do Firebase'} — ${message}`)
  throw new FirebaseConfigurationError(`Configuração do Firebase inválida. ${details.join(' ')}`)
}

export function readFirebaseConfig(source: unknown, runtime: Runtime): FirebaseEmulatorConfig | FirebaseCloudConfig {
  const { VITE_USE_FIREBASE_EMULATORS: useEmulators } = validate(modeSchema, source)

  if (runtime === 'test' && useEmulators !== true) {
    throw new FirebaseConfigurationError('Defina VITE_USE_FIREBASE_EMULATORS=true para manter os testes isolados nos emuladores.')
  }

  if (runtime === 'test' || (runtime === 'development' && useEmulators !== false)) {
    if (useEmulators !== true) {
      throw new FirebaseConfigurationError('Defina VITE_USE_FIREBASE_EMULATORS=true para emuladores ou false para o Firebase real em desenvolvimento.')
    }

    const env = validate(emulatorSchema, source)
    if (env.VITE_FIREBASE_AUTH_EMULATOR_PORT === env.VITE_FIREBASE_FIRESTORE_EMULATOR_PORT) {
      throw new FirebaseConfigurationError('Use portas distintas para os emuladores de Authentication e Firestore.')
    }

    return {
      mode: 'emulator',
      options: {
        projectId: FIREBASE_DEMO_PROJECT_ID,
        apiKey: 'demo-jdf-api-key',
        appId: 'demo-jdf-web',
      },
      host: '127.0.0.1',
      authPort: env.VITE_FIREBASE_AUTH_EMULATOR_PORT,
      firestorePort: env.VITE_FIREBASE_FIRESTORE_EMULATOR_PORT,
    }
  }

  if (useEmulators === true) {
    throw new FirebaseConfigurationError('O build de produção não pode usar emuladores. Defina VITE_USE_FIREBASE_EMULATORS=false para habilitar o Firebase real.')
  }

  const env = validate(cloudSchema, source)
  if (useEmulators !== false) {
    throw new FirebaseConfigurationError('Defina VITE_USE_FIREBASE_EMULATORS=false para habilitar o Firebase real no build de produção.')
  }

  return {
    mode: 'cloud',
    options: {
      apiKey: env.VITE_FIREBASE_API_KEY,
      authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
      projectId: env.VITE_FIREBASE_PROJECT_ID,
      messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
      appId: env.VITE_FIREBASE_APP_ID,
    },
  }
}

export function getFirebaseConfig() {
  const { MODE, DEV } = import.meta.env
  const runtime = MODE === 'test' ? 'test' : DEV || MODE === 'development' ? 'development' : 'production'
  return readFirebaseConfig(import.meta.env, runtime)
}
