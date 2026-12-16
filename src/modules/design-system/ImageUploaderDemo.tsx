import { useEffect, useId, useState } from 'react'
import { Link } from 'react-router'
import { getFirebaseAuth } from '@/lib/firebase'
import { AdminAuthProvider } from '@/modules/admin-auth/AdminAuthProvider'
import { useAdminAuth } from '@/modules/admin-auth/admin-auth-context'
import { imageFolders } from '@/shared/images/image'
import type { ImageFolder, ImageMetadata } from '@/shared/images/image'
import { Button } from '@/shared/ui/button'
import { buttonVariants } from '@/shared/ui/button-variants'
import { ErrorState, LoadingState } from '@/shared/ui/feedback'
import { FieldFrame, fieldControlClass, useField } from '@/shared/ui/field'
import { ImageUploader } from '@/shared/ui/image-uploader'
import { Section, SectionHeading } from '@/shared/ui/layout'

const folderNames: Record<ImageFolder, string> = {
  produtos: 'Produtos', servicos: 'Serviços', banners: 'Banners', portfolio: 'Portfólio',
}
const networkError = 'Não foi possível acessar o serviço de imagens. Confira a conexão e tente novamente.'

async function adminToken(uid: string) {
  const user = getFirebaseAuth().currentUser
  if (!user || user.uid !== uid) throw new Error('Entre novamente com sua conta administrativa.')
  return 'Bearer ' + await user.getIdToken()
}

async function result(response: { ok: boolean; json: () => Promise<unknown> }) {
  const body = await response.json().catch(() => { throw new Error(networkError) })
  if (!response.ok) throw new Error((body as { error?: string } | null)?.error ?? networkError)
  return body as ImageMetadata | null
}

function send(url: string, token: string, fileId: string, form: FormData, progress: (percent: number) => void) {
  return new Promise<ImageMetadata | null>((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open('POST', url)
    xhr.timeout = 150_000
    xhr.setRequestHeader('Authorization', token)
    xhr.setRequestHeader('X-Image-Id', fileId)
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) progress(Math.round(100 * event.loaded / event.total))
    }
    xhr.upload.onload = () => progress(100)
    xhr.onload = () => {
      void result({ ok: xhr.status === 200, json: async () => JSON.parse(xhr.responseText) }).then(resolve, reject)
    }
    xhr.onerror = xhr.ontimeout = xhr.onabort = () => reject(new Error(networkError))
    xhr.send(form)
  })
}

function DemoSlot({ uid, folder }: { uid: string; folder: ImageFolder }) {
  const url = '/api/images?folder=' + folder
  const [attempt, setAttempt] = useState(0)
  const [image, setImage] = useState<ImageMetadata | null | undefined>(undefined)
  const [loadError, setLoadError] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    void adminToken(uid)
      .then((token) => fetch(url, { headers: { Authorization: token }, signal: controller.signal }))
      .then(result)
      .then((data) => { if (!controller.signal.aborted) setImage(data) })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) setLoadError(error instanceof Error ? error.message : networkError)
      })
    return () => controller.abort()
  }, [uid, url, attempt])

  if (loadError) return (
    <ErrorState title="Falha ao carregar a imagem" description={loadError} action={
      <Button variant="outline" onClick={() => { setLoadError(''); setAttempt(attempt + 1) }}>Tentar novamente</Button>
    } />
  )
  if (image === undefined) return <LoadingState title="Carregando imagem…" />

  return (
    <ImageUploader value={image} aspect={folder === 'banners' ? 16 / 9 : 4 / 3}
      onUpload={async (file, alt, progress) => {
        const form = new FormData()
        form.set('file', file)
        form.set('alt', alt)
        const next = await send(url, await adminToken(uid), image?.fileId ?? '', form, progress)
        setImage(next)
      }}
      onRemove={async () => {
        const response = await fetch(url, {
          method: 'DELETE', headers: { Authorization: await adminToken(uid), 'X-Image-Id': image?.fileId ?? '' },
          signal: AbortSignal.timeout(150_000),
        })
        setImage(await result(response))
      }}
    />
  )
}

function AuthorizedDemo({ uid }: { uid: string }) {
  const [folder, setFolder] = useState<ImageFolder>('produtos')
  const field = useField({ id: useId(), label: 'Pasta de destino' })
  return (
    <div className="grid min-w-0 gap-4">
      <FieldFrame field={field}>
        <select {...field.inputProps} className={fieldControlClass} value={folder} onChange={(event) => setFolder(event.target.value as ImageFolder)}>
          {imageFolders.map((item) => <option key={item} value={item}>{folderNames[item]}</option>)}
        </select>
      </FieldFrame>
      <DemoSlot key={folder} uid={uid} folder={folder} />
    </div>
  )
}

function DemoAccess() {
  const { state, session } = useAdminAuth()
  if (state.kind === 'authorized') return <AuthorizedDemo key={state.identity.uid} uid={state.identity.uid} />
  if (state.kind === 'unavailable') return (
    <ErrorState title="Falha ao verificar o acesso" action={<Button variant="outline" onClick={session.retry}>Tentar novamente</Button>} />
  )
  if (state.kind === 'denied') return <ErrorState title="Acesso restrito a administradores ativos" />
  if (state.kind === 'anonymous') return <Link to="/admin/login" className={buttonVariants()}>Entrar como administrador</Link>
  return <LoadingState title="Verificando acesso…" />
}

export function ImageUploaderDemo() {
  return (
    <Section id="imagens" aria-labelledby="imagens-title">
      <SectionHeading id="imagens-title" title="Envio de imagens" description="Use uma imagem de teste. O envio real é restrito a administradores e a URL da imagem é pública." />
      <AdminAuthProvider><DemoAccess /></AdminAuthProvider>
    </Section>
  )
}
