import type { Timestamp } from 'firebase/firestore'
import { getFirebaseClient } from './app'

export function getFirebaseFirestore() {
  return getFirebaseClient().firestore
}

export function firestoreTimestampToDate(value: Timestamp | null | undefined): Date | null {
  return value?.toDate() ?? null
}
