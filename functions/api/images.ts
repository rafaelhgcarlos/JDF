import { imageFolders, imageTypes, maxAltLength, maxUploadBytes } from '../../src/shared/images/image'
import type { ImageFolder, ImageMetadata } from '../../src/shared/images/image'

type Env = {
  FIREBASE_PROJECT_ID?: string
  FIREBASE_WEB_API_KEY?: string
  IMAGEKIT_PRIVATE_KEY?: string
}

type Document = {
  updateTime: string
  fields: Record<string, { stringValue?: string; integerValue?: string; booleanValue?: boolean }>
}

class HttpError extends Error {
  constructor(readonly status: number, message: string) { super(message) }
}

const upstreamError = () => new HttpError(502, 'O serviço de imagens está indisponível. Tente novamente.')
// O modo manual impede que credenciais sejam reenviadas em redirecionamentos no runtime do Pages.
const upstreamFetch = (url: string, options?: RequestInit) =>
  fetch(url, { ...options, redirect: 'manual', signal: AbortSignal.timeout(25_000) })

async function verifyAdmin(request: Request, env: Required<Env>) {
  const token = /^Bearer ([\w.-]+)$/i.exec(request.headers.get('Authorization') ?? '')?.[1]
  if (!token) throw new HttpError(401, 'Entre com sua conta administrativa.')

  const identity = await upstreamFetch(
    'https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=' + encodeURIComponent(env.FIREBASE_WEB_API_KEY),
    { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idToken: token }) },
  )
  const expired = new HttpError(401, 'Sua sessão é inválida ou expirou. Entre novamente.')
  if (identity.status === 400 || identity.status === 401) throw expired
  if (!identity.ok) throw upstreamError()
  const { users } = await identity.json() as { users?: { localId: string; disabled?: boolean }[] }
  const user = users?.[0]
  if (!user || user.disabled || !/^[\w-]{1,128}$/.test(user.localId)) throw expired

  const documents = 'projects/' + encodeURIComponent(env.FIREBASE_PROJECT_ID) + '/databases/(default)/documents'
  const base = 'https://firestore.googleapis.com/v1/' + documents
  const headers = { Authorization: 'Bearer ' + token }
  const read = async (path: string) => {
    const result = await upstreamFetch(base + path, { headers })
    if (result.status === 404) return null
    if (result.status === 401) throw expired
    if (result.status === 403) throw new HttpError(403, 'Acesso administrativo necessário.')
    if (!result.ok) throw upstreamError()
    return await result.json() as Document
  }

  const record = await read('/admins/' + user.localId)
  if (record?.fields.role?.stringValue !== 'ADMIN' || record.fields.active?.booleanValue !== true) {
    throw new HttpError(403, 'Acesso administrativo necessário.')
  }
  return { uid: user.localId, documents, base, headers, read }
}

async function readUpload(request: Request) {
  const contentType = request.headers.get('Content-Type')
  if (!contentType?.startsWith('multipart/form-data;') || !request.body) {
    throw new HttpError(400, 'Selecione uma imagem JPEG, PNG ou WebP.')
  }

  const limit = maxUploadBytes + 8192
  const tooLarge = new HttpError(413, 'A imagem deve ter até 5 MiB.')
  if (Number(request.headers.get('Content-Length')) > limit) throw tooLarge
  const reader = request.body.getReader()
  const chunks: Uint8Array<ArrayBuffer>[] = []
  let size = 0
  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      size += value.byteLength
      if (size > limit) throw tooLarge
      chunks.push(new Uint8Array(value))
    }
  } finally {
    if (size > limit) void reader.cancel().catch(() => undefined)
    reader.releaseLock()
  }

  const form = await new Response(new Blob(chunks), { headers: { 'Content-Type': contentType } }).formData().catch(() => null)
  const file = form?.get('file')
  const alt = form?.get('alt')
  if (typeof alt !== 'string' || alt.trim().length > maxAltLength) {
    throw new HttpError(400, 'Informe um texto alternativo de até 300 caracteres.')
  }
  if (!(file instanceof File) || !imageTypes.includes(file.type)) {
    throw new HttpError(415, 'Use uma imagem JPEG, PNG ou WebP.')
  }
  if (file.size > maxUploadBytes) throw tooLarge

  const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer())
  const text = new TextDecoder().decode(bytes)
  const matches = {
    'image/jpeg': bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255,
    'image/png': [137, 80, 78, 71, 13, 10, 26, 10].every((byte, index) => bytes[index] === byte),
    'image/webp': text.startsWith('RIFF') && text.slice(8) === 'WEBP',
  }
  if (!matches[file.type as keyof typeof matches]) throw new HttpError(415, 'O conteúdo da imagem é inválido.')
  return { file, alt: alt.trim() }
}

function readMetadata(doc: Document): ImageMetadata {
  return {
    url: doc.fields.url?.stringValue ?? '',
    fileId: doc.fields.fileId?.stringValue ?? '',
    alt: doc.fields.alt?.stringValue ?? '',
    width: Number(doc.fields.width?.integerValue),
    height: Number(doc.fields.height?.integerValue),
  }
}

function writeMetadata({ url, fileId, alt, width, height }: ImageMetadata) {
  return { fields: {
    url: { stringValue: url }, fileId: { stringValue: fileId }, alt: { stringValue: alt },
    width: { integerValue: String(width) }, height: { integerValue: String(height) },
  } }
}

async function cleanup(fileId: string, folder: string, headers: HeadersInit) {
  if (!/^[\w-]{1,300}$/.test(fileId)) return
  try {
    const url = 'https://api.imagekit.io/v1/files/' + fileId
    const details = await upstreamFetch(url + '/details', { headers })
    if (details.status === 404) return
    if (!details.ok) throw upstreamError()
    const { filePath } = await details.json() as { filePath?: string }
    if (!filePath?.startsWith(folder + '/')) return
    const deleted = await upstreamFetch(url, { headers, method: 'DELETE' })
    if (!deleted.ok && deleted.status !== 404) throw upstreamError()
  } catch {
    console.warn('Falha na limpeza de imagem da demonstração', fileId)
  }
}

async function upload(request: Request, folder: string, headers: HeadersInit) {
  const { file, alt } = await readUpload(request)
  const form = new FormData()
  form.set('file', file)
  form.set('fileName', 'imagem.' + file.type.split('/')[1])
  form.set('folder', folder)
  form.set('useUniqueFileName', 'true')
  form.set('overwriteFile', 'false')
  form.set('checks', `"file.mime" IN ${JSON.stringify(imageTypes)} AND "file.size" <= ${maxUploadBytes}`)
  const result = await upstreamFetch('https://upload.imagekit.io/api/v1/files/upload', { method: 'POST', headers, body: form })
  if (!result.ok) throw upstreamError()

  const { fileId, url, width, height } = await result.json() as Partial<ImageMetadata>
  if (
    typeof fileId !== 'string' || !/^[\w-]{1,300}$/.test(fileId)
    || typeof url !== 'string' || !/^https:\/\/[^\s]+$/.test(url) || url.length > 2048
    || !Number.isInteger(width) || !width || width < 1 || width > 2400
    || !Number.isInteger(height) || !height || height < 1 || height > 2400
  ) {
    if (fileId) await cleanup(fileId, folder, headers)
    throw upstreamError()
  }
  return { fileId, url, width, height, alt }
}

function json(data: unknown, status = 200) {
  return Response.json(data, { status, headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' } })
}

export async function onRequest({ request, env }: { request: Request; env: Env }) {
  try {
    const { method } = request
    if (!['GET', 'POST', 'DELETE'].includes(method)) throw new HttpError(405, 'Método indisponível.')
    const { FIREBASE_PROJECT_ID, FIREBASE_WEB_API_KEY, IMAGEKIT_PRIVATE_KEY } = env
    if (!FIREBASE_PROJECT_ID || !FIREBASE_WEB_API_KEY || !IMAGEKIT_PRIVATE_KEY) {
      throw new HttpError(503, 'A integração de imagens ainda não está configurada.')
    }
    const admin = await verifyAdmin(request, { FIREBASE_PROJECT_ID, FIREBASE_WEB_API_KEY, IMAGEKIT_PRIVATE_KEY })
    const params = new URL(request.url).searchParams
    const folder = params.get('folder')
    const target = params.get('target')
    if (!(target === 'institutional' && folder === 'institucional') && !imageFolders.includes(folder as ImageFolder)) throw new HttpError(400, 'Selecione um destino válido.')
    const imageKitHeaders = { Authorization: 'Basic ' + btoa(IMAGEKIT_PRIVATE_KEY + ':') }
    if (target === 'service' || target === 'banner' || target === 'portfolio' || target === 'institutional') {
      const targetFolder = { service: 'servicos', banner: 'banners', portfolio: 'portfolio', institutional: 'institucional' }[target]
      if (folder !== targetFolder || method !== 'POST') throw new HttpError(405, 'Método indisponível.')
      return json(await upload(request, '/jdf/' + targetFolder, imageKitHeaders))
    }
    if (target !== null) throw new HttpError(400, 'Selecione um destino válido.')
    const path = '/imageDemos/' + admin.uid + '/images/' + folder
    const current = await admin.read(path)
    const previous = current && readMetadata(current)
    if (method === 'GET') return json(previous)

    const conflict = new HttpError(409, 'A imagem foi alterada em outra sessão. Atualize a página e tente novamente.')
    if ((request.headers.get('X-Image-Id') ?? '') !== (previous?.fileId ?? '')) throw conflict
    if (method === 'DELETE' && !current) return json(null)

    const imageFolder = '/jdf/design-system/' + folder + '/' + admin.uid
    const next = method === 'POST' ? await upload(request, imageFolder, imageKitHeaders) : null
    const currentDocument = current ? { updateTime: current.updateTime } : { exists: false }
    const name = admin.documents + path
    const mutation = next ? { update: { name, ...writeMetadata(next) } } : { delete: name }
    const write = await upstreamFetch(admin.base + ':commit', {
      method: 'POST',
      headers: { ...admin.headers, 'Content-Type': 'application/json' },
      body: JSON.stringify({ writes: [{ ...mutation, currentDocument }] }),
    }).catch(() => null)
    if (!write || write.status >= 500 || write.status === 408) {
      // Uma falha de transporte pode ocorrer após a escrita. Só confirme a troca se ela estiver visível.
      const confirmed = await admin.read(path)
      if (next ? confirmed?.fields.fileId?.stringValue !== next.fileId : confirmed !== null) throw upstreamError()
    } else if (!write.ok) {
      if (next && write.status >= 400) await cleanup(next.fileId, imageFolder, imageKitHeaders)
      if ([404, 409, 412].includes(write.status)) throw conflict
      if (write.status === 400) {
        const body = await write.json().catch(() => null) as { error?: { status?: string } } | null
        if (body?.error?.status === 'FAILED_PRECONDITION') throw conflict
      }
      if (write.status === 403 || write.status === 401) throw new HttpError(write.status, 'Acesso administrativo necessário.')
      throw upstreamError()
    }
    if (previous) await cleanup(previous.fileId, imageFolder, imageKitHeaders)
    return json(next)
  } catch (error) {
    const failure = error instanceof HttpError ? error : upstreamError()
    return json({ error: failure.message }, failure.status)
  }
}
