import { doc, serverTimestamp } from 'firebase/firestore'
import type { Firestore, Transaction } from 'firebase/firestore'

// A revisão só muda se a mesma transação que altera a vitrine for confirmada.
export function updatePublicRevision(transaction: Transaction, db: Firestore) {
  transaction.set(doc(db, 'settings', 'revision'), { updatedAt: serverTimestamp() })
}
