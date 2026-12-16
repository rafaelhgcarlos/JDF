export { FirebaseConfigurationError } from '@/config/env'
export { CONTENT_STATUS } from '@/types/firebase'
export type {
  AdminDocument, BannerDocument, ClassificationDocument, ContentDocument, ContentStatus, FirestoreTimestamps,
  PortfolioDocument, ProductDocument, PromotionDocument, PublicImage, PublicSettingsDocument, ServiceDocument, TestimonialDocument,
} from '@/types/firebase'
export { describeFirebaseAuthError, getFirebaseAuth } from './auth'
export type { FirebaseAuthError } from './auth'
export { FIRESTORE_COLLECTIONS, PUBLIC_SETTINGS_ID } from './collections'
export type { FirestoreCollectionName } from './collections'
export { firestoreTimestampToDate, getFirebaseFirestore } from './firestore'
