import type { ClassificationDocument, PublicImage } from '@/types/firebase'

export type Kind = 'categories' | 'brands'
export type Item = ClassificationDocument & { id: string }
export type Fields = { name: string; slug: string; visible: boolean; image: PublicImage | null }

export const labels = {
  categories: { title: 'Categorias', singular: 'categoria', image: 'Imagem', description: 'Agrupe produtos para facilitar a navegação na loja.' },
  brands: { title: 'Marcas', singular: 'marca', image: 'Logotipo', description: 'Organize as marcas dos produtos e seus logotipos.' },
}

export function normalize(value: string) {
  return value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim().replace(/\s+/g, ' ')
}

export function slugify(value: string) {
  return normalize(value).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 120).replace(/-$/, '')
}

export function visible(item: Item) {
  return item.status === 'PUBLISHED' && item.active
}

export function fieldsOf(item?: Item): Fields {
  return item ? { name: item.name, slug: item.slug, visible: visible(item), image: item.image ?? null }
    : { name: '', slug: '', visible: true, image: null }
}

// Dados antigos podem conter mais de um proprietário para o mesmo valor.
function addOwner(index: Map<string, string | null>, value: string, id: string) {
  index.set(value, index.has(value) ? null : id)
}

export function indexCatalog(items: Item[]) {
  const names = new Map<string, string | null>()
  const slugs = new Map<string, string | null>()
  const entries = items.map(item => {
    const name = normalize(item.name)
    addOwner(names, name, item.id)
    addOwner(slugs, item.slug, item.id)
    return { name, item }
  })
  return { entries, names, slugs }
}

function occupied(index: Map<string, string | null>, value: string, id?: string) {
  const owner = index.get(value)
  return owner !== undefined && owner !== id
}

export function validate(fields: Fields, index: ReturnType<typeof indexCatalog>, id?: string) {
  const errors: { name?: string; slug?: string } = {}
  const name = normalize(fields.name)
  if (!name) errors.name = 'Informe o nome.'
  else if (fields.name.trim().length > 120) errors.name = 'Use até 120 caracteres.'
  else if (occupied(index.names, name, id)) errors.name = 'Esse nome já está cadastrado.'
  if (!fields.slug || fields.slug.length > 120 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(fields.slug)) {
    errors.slug = 'Use letras minúsculas, números e hífens entre palavras.'
  } else if (occupied(index.slugs, fields.slug, id)) errors.slug = 'Esse slug já está em uso.'
  return errors
}
