export const FIRESTORE_COLLECTIONS = {
  ADMINS: 'admins',
  SETTINGS: 'settings',
  PRODUCTS: 'products',
  CATEGORIES: 'categories',
  BRANDS: 'brands',
  SERVICES: 'services',
  PORTFOLIO: 'portfolio',
  BANNERS: 'banners',
  PROMOTIONS: 'promotions',
  TESTIMONIALS: 'testimonials',
  AUDIT_LOGS: 'auditLogs',
} as const

export type FirestoreCollectionName = typeof FIRESTORE_COLLECTIONS[keyof typeof FIRESTORE_COLLECTIONS]
export const PUBLIC_SETTINGS_ID = 'public'
