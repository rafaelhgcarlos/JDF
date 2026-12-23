import { collection, doc, getDocsFromServer, limit, query, runTransaction, serverTimestamp } from 'firebase/firestore'
import type { Firestore } from 'firebase/firestore'
import { getFirebaseFirestore } from '@/lib/firebase'
import { institutionalSchema } from './institutional-model'
import type { InstitutionalContent, SectionId } from './institutional-model'

export type InstitutionalRecord = { content: InstitutionalContent; revision: string }
export class InstitutionalConflict extends Error {}

// Grupos de no máximo três seções mantêm a validação de imagens dentro do limite de expressões do Firestore.
const parts = {
  identity: ['cover', 'company', 'offer'],
  capabilities: ['purpose', 'segments', 'safety'],
  references: ['projects', 'partners', 'contact'],
} as const satisfies Record<string, readonly SectionId[]>
const partNames = Object.keys(parts) as (keyof typeof parts)[]
type Version = 'public' | 'draft'

function partRefs(db: Firestore, version: Version) {
  return partNames.map((name) => doc(db, 'institutional', version, 'parts', name))
}

export async function readInstitutional(id: Version = 'public', db = getFirebaseFirestore()): Promise<InstitutionalRecord | null> {
  const snapshot = await getDocsFromServer(query(collection(db, 'institutional', id, 'parts'), limit(partNames.length)))
  if (snapshot.empty) return null
  const documents = snapshot.docs.map((item) => item.data())
  const { revision, order } = documents[0]!
  if (documents.length !== partNames.length || typeof revision !== 'string' || !revision ||
    documents.some((data) => data.revision !== revision || JSON.stringify(data.order) !== JSON.stringify(order))) throw new Error('Revisão institucional inválida.')
  const sections = Object.assign({}, ...documents.map((data) => data.sections)) as unknown
  return { content: institutionalSchema.parse({ order, sections }), revision }
}

export async function saveInstitutional(content: InstitutionalContent, previousRevision: string | null, publish: boolean, db: Firestore = getFirebaseFirestore()) {
  const valid = institutionalSchema.parse(content)
  const revision = crypto.randomUUID()
  const draft = partRefs(db, 'draft')
  const publicRefs = publish ? partRefs(db, 'public') : []
  await runTransaction(db, async (transaction) => {
    const current = await Promise.all(draft.map((ref) => transaction.get(ref)))
    if (current.some((item) => (item.data()?.revision ?? null) !== previousRevision)) throw new InstitutionalConflict('Outra sessão alterou o conteúdo. Reabra o módulo antes de salvar.')
    const published = await Promise.all(publicRefs.map((ref) => transaction.get(ref)))
    partNames.forEach((name, index) => {
      const sections = Object.fromEntries(parts[name].map((id) => [id, valid.sections[id]]))
      const fields = { sections, order: valid.order, revision, updatedAt: serverTimestamp() }
      const prior = current[index]!
      transaction.set(draft[index]!, { ...fields, createdAt: prior.exists() ? prior.data().createdAt : serverTimestamp() })
      const priorPublic = published[index]
      if (priorPublic) transaction.set(publicRefs[index]!, { ...fields, createdAt: priorPublic.exists() ? priorPublic.data().createdAt : serverTimestamp() })
    })
  })
  return { content: valid, revision }
}
