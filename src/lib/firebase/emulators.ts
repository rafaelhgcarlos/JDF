import { connectAuthEmulator } from 'firebase/auth'
import type { Auth } from 'firebase/auth'
import { connectFirestoreEmulator } from 'firebase/firestore'
import type { Firestore } from 'firebase/firestore'
import type { FirebaseEmulatorConfig } from '@/config/env'

export function connectFirebaseEmulators(auth: Auth, firestore: Firestore, config: FirebaseEmulatorConfig) {
  connectAuthEmulator(auth, `http://${config.host}:${config.authPort}`, { disableWarnings: true })
  connectFirestoreEmulator(firestore, config.host, config.firestorePort)
}
