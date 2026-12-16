import { FirebaseError } from 'firebase/app'
import {
  browserLocalPersistence, browserSessionPersistence, onIdTokenChanged, sendPasswordResetEmail,
  setPersistence, signInWithEmailAndPassword, signOut,
} from 'firebase/auth'
import { doc, onSnapshot } from 'firebase/firestore'
import { FIRESTORE_COLLECTIONS, getFirebaseAuth, getFirebaseFirestore } from '@/lib/firebase'

export type AdminIdentity = { uid: string; email: string | null; displayName: string | null }
export type AdminCredentials = { email: string; password: string; remember: boolean }
export type AccessObservation = 'allowed' | 'denied' | 'unverified'

export const adminAuthService = {
  watchIdentity(change: (user: AdminIdentity | null) => void) {
    return onIdTokenChanged(getFirebaseAuth(), (user) => change(user && {
      uid: user.uid, email: user.email, displayName: user.displayName,
    }))
  },

  watchAccess(uid: string, change: (access: AccessObservation) => void, fail: (error: unknown) => void) {
    const ref = doc(getFirebaseFirestore(), FIRESTORE_COLLECTIONS.ADMINS, uid)
    return onSnapshot(ref, { includeMetadataChanges: true }, (snapshot) => {
      if (snapshot.metadata.fromCache || snapshot.metadata.hasPendingWrites) {
        change('unverified')
        return
      }

      const record = snapshot.data()
      change(record?.role === 'ADMIN' && record.active === true ? 'allowed' : 'denied')
    }, fail)
  },

  async signIn({ email, password, remember }: AdminCredentials) {
    const auth = getFirebaseAuth()
    await setPersistence(auth, remember ? browserLocalPersistence : browserSessionPersistence)
    await signInWithEmailAndPassword(auth, email, password)
  },

  signOut() {
    return signOut(getFirebaseAuth())
  },

  async recover(email: string) {
    const auth = getFirebaseAuth()
    auth.languageCode = 'pt-BR'
    try {
      await sendPasswordResetEmail(auth, email)
    } catch (error) {
      if (!(error instanceof FirebaseError) || !['auth/user-not-found', 'auth/user-disabled'].includes(error.code)) throw error
    }
  },
}

export function isExpiredSession(error: unknown) {
  return error instanceof FirebaseError && [
    'unauthenticated', 'auth/user-token-expired', 'auth/invalid-user-token', 'auth/user-disabled', 'auth/user-not-found',
  ].includes(error.code)
}
