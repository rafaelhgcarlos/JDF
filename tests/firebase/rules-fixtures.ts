import { initializeTestEnvironment } from '@firebase/rules-unit-testing'
import type { RulesTestContext, RulesTestEnvironment } from '@firebase/rules-unit-testing'
import { collection, doc, limit, query, serverTimestamp, Timestamp, where, writeBatch } from 'firebase/firestore'
import type { DocumentData, QueryConstraint } from 'firebase/firestore'
import { afterAll, beforeAll, beforeEach } from 'vitest'
import { FIREBASE_DEMO_PROJECT_ID } from '@/config/env'
import { CONTENT_STATUS, FIRESTORE_COLLECTIONS } from '@/lib/firebase'
import type {
  AdminDocument, BannerDocument, ClassificationDocument, ContentDocument, PortfolioDocument, ProductDocument,
  PromotionDocument, ServiceDocument, TestimonialDocument,
} from '@/lib/firebase'

export const projectId = FIREBASE_DEMO_PROJECT_ID
export const host = '127.0.0.1'
export const authPort = 9099
export const firestorePort = 8080

export function openRulesEnvironment() {
  if (
    process.env.GCLOUD_PROJECT !== projectId ||
    process.env.FIREBASE_AUTH_EMULATOR_HOST !== `${host}:${authPort}` ||
    process.env.FIRESTORE_EMULATOR_HOST !== `${host}:${firestorePort}`
  ) {
    throw new Error('Use npm run test:firebase com os emuladores locais do projeto demo-jdf.')
  }

  return initializeTestEnvironment({ projectId, firestore: { host, port: firestorePort } })
}

export const adminUid = 'admin-ficticio'
export const regularUid = 'usuario-ficticio'
export const fixtureDate = Timestamp.fromMillis(Date.UTC(2026, 0, 1))
export const adminRecord = { role: 'ADMIN', active: true, createdAt: fixtureDate, updatedAt: fixtureDate } satisfies AdminDocument

export function rulesSuite() {
  let environment: RulesTestEnvironment | undefined

  function env() {
    if (!environment) throw new Error('O ambiente de regras da JDF não foi inicializado.')
    return environment
  }

  beforeAll(async () => { environment = await openRulesEnvironment() })
  beforeEach(async () => { await env().clearFirestore() })
  afterAll(async () => {
    try {
      await environment?.clearFirestore()
    } finally {
      await environment?.cleanup()
    }
  })

  async function seed(records: Record<string, DocumentData>) {
    await env().withSecurityRulesDisabled(async (context) => {
      const firestore = context.firestore()
      const batch = writeBatch(firestore)
      for (const [path, data] of Object.entries(records)) batch.set(doc(firestore, path), data)
      await batch.commit()
    })
  }

  return {
    seed,
    visitor: () => env().unauthenticatedContext().firestore(),
    user: (uid = regularUid) => env().authenticatedContext(uid).firestore(),
    admin: () => env().authenticatedContext(adminUid).firestore(),
    seedAdmin: () => seed({ [`${FIRESTORE_COLLECTIONS.ADMINS}/${adminUid}`]: adminRecord }),
  }
}

export const catalogCollections = ['products', 'categories', 'brands', 'promotions'] as const
export const institutionalCollections = ['services', 'portfolio', 'banners', 'testimonials'] as const

const namedFixture = { name: 'Item fictício', slug: 'item-ficticio' }
type DomainFields<T> = Omit<T, keyof ContentDocument>

export const contents = {
  products: { ...namedFixture, categoryId: 'categoria-ficticia', brandId: 'marca-ficticia', featured: true },
  categories: { ...namedFixture, order: 1 },
  brands: { ...namedFixture, order: 1 },
  promotions: { productId: 'produto-ficticio', priceCents: 1200, startsAt: fixtureDate, endsAt: Timestamp.fromMillis(fixtureDate.toMillis() + 60_000) },
  services: namedFixture,
  portfolio: {
    title: 'Trabalho fictício', authorized: true, serviceId: 'servico-ficticio',
    image: { url: 'https://example.test/portfolio.webp', id: 'foto-ficticia', width: 800, height: 600, alt: 'Trabalho fictício ilustrado' },
  },
  banners: { title: 'Banner fictício', destination: '/servicos', order: 1 },
  testimonials: { displayName: 'Cliente fictício', text: 'Depoimento de teste.', authorized: true },
} satisfies {
  products: DomainFields<ProductDocument>
  categories: DomainFields<ClassificationDocument>
  brands: DomainFields<ClassificationDocument>
  promotions: DomainFields<PromotionDocument>
  services: DomainFields<ServiceDocument>
  portfolio: DomainFields<PortfolioDocument>
  banners: DomainFields<BannerDocument>
  testimonials: DomainFields<TestimonialDocument>
}

export function storedContent(data: DocumentData) {
  return { status: CONTENT_STATUS.PUBLISHED, active: true, createdAt: fixtureDate, updatedAt: fixtureDate, ...data }
}

export function newContent(data: DocumentData) {
  return { status: CONTENT_STATUS.DRAFT, active: false, createdAt: serverTimestamp(), updatedAt: serverTimestamp(), ...data }
}

export function publishedQuery(firestore: ReturnType<RulesTestContext['firestore']>, path: string, ...constraints: QueryConstraint[]) {
  return query(collection(firestore, path), where('status', '==', CONTENT_STATUS.PUBLISHED), where('active', '==', true), ...constraints, limit(25))
}
