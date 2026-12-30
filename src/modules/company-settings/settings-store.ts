import { updatePublicRevision } from '@/lib/firebase/public-revision'
import { doc, getDoc, getDocFromServer, runTransaction, serverTimestamp } from 'firebase/firestore'
import type { Firestore } from 'firebase/firestore'
import { FIRESTORE_COLLECTIONS, getFirebaseFirestore, PUBLIC_SETTINGS_ID } from '@/lib/firebase'
import type { PublicSettingsDocument } from '@/types/firebase'
import { settingsToForm } from './settings-model'
import type { SettingsValues } from './settings-model'

function settingsRef(db: Firestore) {
  return doc(db, FIRESTORE_COLLECTIONS.SETTINGS, PUBLIC_SETTINGS_ID)
}

export async function readSettings(fromServer = false, db = getFirebaseFirestore()) {
  const ref = settingsRef(db)
  const snapshot = await (fromServer ? getDocFromServer(ref) : getDoc(ref))
  return (snapshot.data() as PublicSettingsDocument | undefined) ?? null
}

export class SettingsConflict extends Error {}

export async function saveSettings(next: SettingsValues, original: SettingsValues | null, db = getFirebaseFirestore()) {
  const ref = settingsRef(db)
  await runTransaction(db, async (transaction) => {
    const snapshot = await transaction.get(ref)
    const current = (snapshot.data() as PublicSettingsDocument | undefined) ?? null
    if (JSON.stringify(settingsToForm(current)) !== JSON.stringify(settingsToForm(original))) {
      throw new SettingsConflict('Outra sessão alterou as configurações. Copie sua edição antes de reabrir a página.')
    }
    updatePublicRevision(transaction, db)
    if (snapshot.exists()) {
      transaction.update(ref, { ...next, updatedAt: serverTimestamp() })
    } else {
      transaction.set(ref, { ...next, createdAt: serverTimestamp(), updatedAt: serverTimestamp() })
    }
  })
}
