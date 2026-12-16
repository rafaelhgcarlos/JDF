import { getFirebaseAuth } from '@/lib/firebase'
import type { ImageMetadata } from './image'

export const networkError = 'Não foi possível acessar o serviço de imagens. Confira a conexão e tente novamente.'

export async function adminToken(uid: string) {
  const user = getFirebaseAuth().currentUser
  if (!user || user.uid !== uid) throw new Error('Entre novamente com sua conta administrativa.')
  return 'Bearer ' + await user.getIdToken()
}

export async function readImageResponse(response: { ok: boolean; json: () => Promise<unknown> }) {
  const body = await response.json().catch(() => { throw new Error(networkError) })
  if (!response.ok) throw new Error((body as { error?: string } | null)?.error ?? networkError)
  return body as ImageMetadata | null
}

export function sendImage(url: string, token: string, form: FormData, progress: (percent: number) => void, previousFileId?: string) {
  return new Promise<ImageMetadata | null>((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open('POST', url)
    xhr.timeout = 150_000
    xhr.setRequestHeader('Authorization', token)
    if (previousFileId !== undefined) xhr.setRequestHeader('X-Image-Id', previousFileId)
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) progress(Math.round(100 * event.loaded / event.total))
    }
    xhr.upload.onload = () => progress(100)
    xhr.onload = () => {
      void readImageResponse({ ok: xhr.status === 200, json: async () => JSON.parse(xhr.responseText) }).then(resolve, reject)
    }
    xhr.onerror = xhr.ontimeout = xhr.onabort = () => reject(new Error(networkError))
    xhr.send(form)
  })
}
