import type { Timestamp } from 'firebase/firestore'

export const CONTENT_STATUS = {
  DRAFT: 'DRAFT',
  PUBLISHED: 'PUBLISHED',
  ARCHIVED: 'ARCHIVED',
} as const

export type ContentStatus = typeof CONTENT_STATUS[keyof typeof CONTENT_STATUS]

export type FirestoreTimestamps = {
  createdAt: Timestamp | null
  updatedAt: Timestamp | null
}
