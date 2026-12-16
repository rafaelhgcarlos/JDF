import { getApps, initializeApp } from 'firebase/app'
import { getAuth } from 'firebase/auth'
import type { Auth } from 'firebase/auth'
import { getFirestore } from 'firebase/firestore'
import type { Firestore } from 'firebase/firestore'
import { FirebaseConfigurationError, getFirebaseConfig } from '@/config/env'
import { connectFirebaseEmulators } from './emulators'

const appName = 'jdf'

type FirebaseClient = {
  configKey: string
  auth: Auth
  firestore: Firestore
}

let client = import.meta.hot?.data?.firebaseClient as FirebaseClient | undefined

export function getFirebaseClient(): FirebaseClient {
  const configuration = getFirebaseConfig()
  const configKey = JSON.stringify(configuration)

  if (client) {
    if (client.configKey !== configKey) {
      throw new FirebaseConfigurationError('A configuração do Firebase mudou. Recarregue a página para usar o novo ambiente.')
    }
    return client
  }

  // Apenas este módulo pode expor os serviços depois de conectá-los ao ambiente selecionado.
  if (getApps().some(({ name }) => name === appName)) {
    throw new FirebaseConfigurationError('Já existe uma instância JDF fora da inicialização central. Recarregue a página.')
  }

  const app = initializeApp(configuration.options, appName)
  const auth = getAuth(app)
  const firestore = getFirestore(app)
  if (configuration.mode === 'emulator') {
    connectFirebaseEmulators(auth, firestore, configuration)
  }

  client = { configKey, auth, firestore }
  if (import.meta.hot?.data) import.meta.hot.data.firebaseClient = client
  return client
}
