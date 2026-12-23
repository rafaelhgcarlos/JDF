import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { ArrowDown, ArrowUp, Eye, Globe, Save } from 'lucide-react'
import { Link } from 'react-router'
import { Button, IconButton } from '@/shared/ui/button'
import { buttonVariants } from '@/shared/ui/button-variants'
import { Input } from '@/shared/ui/input'
import { Textarea } from '@/shared/ui/textarea'
import { Select } from '@/shared/ui/select'
import { Checkbox } from '@/shared/ui/checkbox'
import { ErrorState, LoadingState } from '@/shared/ui/feedback'
import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogTitle } from '@/shared/ui/alert-dialog'
import { adminToken, sendImage } from '@/shared/images/image-client'
import { useAdminAuth } from '@/modules/admin-auth/admin-auth-context'
import { useUnsavedChanges } from '@/modules/admin-panel/unsaved-changes'
import { readSettings } from '@/modules/company-settings/settings-store'
import type { SettingsValues } from '@/modules/company-settings/settings-model'
import { listPublishedServices } from './public-menu-store'
import type { PublicService } from '@/modules/services/public-service-model'
import { publicContact, publicNavigation } from './public-navigation'
import { emptyInstitutional, institutionalSchema, sectionLabels } from './institutional-model'
import type { InstitutionalSection, SectionId } from './institutional-model'
import { InstitutionalConflict, readInstitutional, saveInstitutional } from './institutional-store'
import type { InstitutionalRecord } from './institutional-store'
import { InstitutionalPublication, useInstitutionalAssets } from './PublicAboutContent'

const ImageUploader = lazy(() => import('@/shared/ui/image-uploader').then(({ ImageUploader }) => ({ default: ImageUploader })))
const fieldLabels: Record<SectionId, [string, string, string]> = {
  cover: ['Subtítulo comercial', 'Texto complementar', 'Destaques (um por linha)'],
  company: ['Apresentação complementar', 'História', 'Marcos (um por linha)'],
  offer: ['Apresentação da oferta', 'Especialidades', 'Materiais (um por linha)'],
  purpose: ['Missão', 'Visão', 'Valores (um por linha)'],
  segments: ['Área de atuação', 'Diferenciais (um por linha)', 'Segmentos (um por linha)'],
  safety: ['Política de segurança', 'Qualificações (uma por linha)', 'Certificações (uma por linha)'],
  projects: ['Apresentação dos projetos', 'Texto complementar', 'Realizações (uma por linha)'],
  partners: ['Apresentação das parcerias', 'Parceiros autorizados (um por linha)', 'Clientes autorizados (um por linha)'],
  contact: ['Chamada comercial', 'Texto complementar', 'Informações de atendimento (uma por linha)'],
}

type EditorData = { draft: InstitutionalRecord | null; published: InstitutionalRecord | null; settings: SettingsValues | null; services: PublicService[] }

function Editor({ initial }: { initial: EditorData }) {
  const { state } = useAdminAuth()
  const [baseline, setBaseline] = useState(initial.draft?.content ?? initial.published?.content ?? emptyInstitutional())
  const [content, setContent] = useState(baseline)
  const [revision, setRevision] = useState(initial.draft?.revision ?? null)
  const [publishedRevision, setPublishedRevision] = useState(initial.published?.revision ?? null)
  const [selected, setSelected] = useState<SectionId>(content.order[0]!)
  const [preview, setPreview] = useState(false)
  const [confirmPublish, setConfirmPublish] = useState(false)
  const [saving, setSaving] = useState<'draft' | 'publish' | null>(null)
  const [imageBusy, setImageBusy] = useState(false)
  const [status, setStatus] = useState('')
  const [failure, setFailure] = useState('')
  const pending = useRef(false)
  const dirty = JSON.stringify(content) !== JSON.stringify(baseline)
  const disabled = Boolean(saving || imageBusy)
  const current = content.sections[selected]
  const assets = useInstitutionalAssets(initial.settings, content)
  const publicState = { kind: 'ready', settings: initial.settings } as const
  const resources = { settings: initial.settings, links: publicNavigation(publicState), contact: publicContact(publicState), services: initial.services, ...assets }
  useUnsavedChanges(dirty || imageBusy, imageBusy ? undefined : async () => { await persist(false) })

  function change(patch: Partial<InstitutionalSection>, id = selected) {
    setContent((previous) => {
      const next = { ...previous.sections[id], ...patch }
      if (!next.image) delete next.image
      return { ...previous, sections: { ...previous.sections, [id]: next } }
    })
    setStatus(''); setFailure('')
  }

  function reorder(id: SectionId, delta: number) {
    setContent((previous) => {
      const order = [...previous.order]
      const index = order.indexOf(id)
      const next = index + delta
      if (next < 0 || next >= order.length) return previous
      ;[order[index], order[next]] = [order[next]!, order[index]!]
      return { ...previous, order }
    })
    setStatus(''); setFailure('')
  }

  async function persist(publish: boolean) {
    if (pending.current || imageBusy) throw new Error('Aguarde a operação atual.')
    pending.current = true
    setSaving(publish ? 'publish' : 'draft')
    setFailure(''); setStatus('')
    try {
      const parsed = institutionalSchema.parse(content)
      const result = await saveInstitutional(parsed, revision, publish)
      setContent(result.content); setBaseline(result.content); setRevision(result.revision)
      if (publish) setPublishedRevision(result.revision)
      setStatus(publish ? 'Apresentação publicada.' : 'Rascunho salvo.')
    } catch (error) {
      setFailure(error instanceof InstitutionalConflict ? error.message : 'Não foi possível salvar o conteúdo. Confira a conexão e os campos e tente novamente.')
      throw error
    } finally { pending.current = false; setSaving(null) }
  }

  async function upload(file: File, alt: string, progress: (value: number) => void) {
    if (state.kind !== 'authorized') throw new Error('Entre novamente com sua conta administrativa.')
    const form = new FormData(); form.set('file', file); form.set('alt', alt)
    const result = await sendImage('/api/images?folder=institucional&target=institutional', await adminToken(state.identity.uid), form, progress)
    if (!result) throw new Error('Não foi possível confirmar o envio da imagem.')
    const { fileId, ...image } = result
    change({ image: { ...image, id: fileId } })
  }

  return <section className="institutional-editor space-y-6" aria-label="Editor institucional">
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div className="min-w-0"><h2 className="text-h2">Apresentação institucional</h2><p className="mt-2 text-body-sm text-muted-foreground">Organize o conteúdo da página Sobre e dos slides. Use fotografias, clientes e certificações autorizados e confirmados.</p>
        <p className="mt-2 text-label font-semibold text-interactive">{publishedRevision ? revision === publishedRevision ? 'Versão publicada' : 'Rascunho e versão publicada' : 'Ainda não publicado'}{dirty ? ' · Alterações não salvas' : ''}</p></div>
      <Link to="/sobre" target="_blank" rel="noopener noreferrer" className={buttonVariants({ variant: 'outline' })}>Ver página pública</Link>
    </div>
    <div className="flex flex-wrap gap-2">
      <Button variant={preview ? 'primary' : 'outline'} disabled={disabled} aria-pressed={preview} onClick={() => setPreview(!preview)}><Eye aria-hidden="true" /> {preview ? 'Voltar à edição' : 'Pré-visualizar'}</Button>
      <Button variant="outline" disabled={disabled} loading={saving === 'draft'} onClick={() => void persist(false).catch(() => {})}><Save aria-hidden="true" /> Salvar rascunho</Button>
      <Button disabled={disabled} loading={saving === 'publish'} onClick={() => setConfirmPublish(true)}><Globe aria-hidden="true" /> Publicar</Button>
    </div>
    {status && <p role="status" className="text-success font-medium">{status}</p>}
    {failure && <p role="alert" className="text-destructive-text">{failure}</p>}
    {preview ? <div className="min-w-0 rounded-panel bg-background p-3 sm:p-5"><InstitutionalPublication content={content} resources={resources} preview /></div> :
      <div className="grid min-w-0 items-start gap-5 xl:grid-cols-[minmax(15rem,0.8fr)_minmax(0,1.8fr)]">
        <section aria-label="Selecionar e ordenar seção" className="grid gap-3 rounded-panel bg-surface p-4 xl:hidden">
          <Select label="Seção para editar" value={selected} disabled={disabled} onChange={(event) => setSelected(event.target.value as SectionId)}>
            {content.order.map((id, index) => <option key={id} value={id}>{index + 1}. {sectionLabels[id]}{content.sections[id].visible ? '' : ' (oculta)'}</option>)}
          </Select>
          <div className="flex flex-wrap items-center justify-between gap-2"><p className="text-body-sm text-muted-foreground">Posição {content.order.indexOf(selected) + 1} de {content.order.length}</p>
            <div className="flex gap-1"><IconButton variant="outline" label="Mover seção selecionada para cima" disabled={disabled || content.order[0] === selected} onClick={() => reorder(selected, -1)}><ArrowUp aria-hidden="true" /></IconButton>
              <IconButton variant="outline" label="Mover seção selecionada para baixo" disabled={disabled || content.order.at(-1) === selected} onClick={() => reorder(selected, 1)}><ArrowDown aria-hidden="true" /></IconButton></div>
          </div>
        </section>
        <section aria-labelledby="institutional-order" className="hidden rounded-panel bg-surface p-4 sm:p-5 xl:block">
          <h3 id="institutional-order" className="text-h4">Ordem e visibilidade</h3>
          <p className="mt-1 text-body-sm text-muted-foreground">Selecione uma seção para editar. As setas alteram a ordem na página e nos slides.</p>
          <ol className="mt-4 grid gap-2">
            {content.order.map((id, index) => <li key={id} className="flex min-w-0 flex-wrap items-center gap-1 rounded-control bg-surface-elevated p-2">
              <button type="button" disabled={disabled} aria-pressed={selected === id} onClick={() => setSelected(id)} className="min-h-11 min-w-0 flex-1 rounded-control px-2 text-left text-label font-semibold wrap-anywhere aria-pressed:bg-navigation-selected">{sectionLabels[id]}{!content.sections[id].visible && <span className="block text-caption text-muted-foreground">Oculta</span>}</button>
              <IconButton label={'Mover ' + sectionLabels[id] + ' para cima'} disabled={disabled || index === 0} onClick={() => reorder(id, -1)}><ArrowUp aria-hidden="true" /></IconButton>
              <IconButton label={'Mover ' + sectionLabels[id] + ' para baixo'} disabled={disabled || index === content.order.length - 1} onClick={() => reorder(id, 1)}><ArrowDown aria-hidden="true" /></IconButton>
            </li>)}
          </ol>
        </section>
        <section aria-labelledby="institutional-edit-section" className="min-w-0 rounded-panel bg-surface p-4 sm:p-6" key={selected}>
          <h3 id="institutional-edit-section" className="text-h3">{sectionLabels[selected]}</h3>
          <fieldset disabled={Boolean(saving)} className="mt-5 grid min-w-0 gap-5">
            <label className="flex items-center gap-2 text-label font-semibold"><Checkbox checked={current.visible} disabled={disabled} onCheckedChange={(value) => change({ visible: value === true })} /> Exibir esta seção</label>
            <Input label="Título personalizado" maxLength={120} value={current.title} disabled={disabled} placeholder={selected === 'cover' ? 'Crescendo junto com você!' : sectionLabels[selected]} onChange={(event) => change({ title: event.target.value })} />
            {selected === 'company' && <p className="text-body-sm text-muted-foreground">Nome e descrição vêm das <Link className="underline" to="/admin/configuracoes">configurações da empresa</Link>.</p>}
            {selected === 'offer' && <p className="text-body-sm text-muted-foreground">Os serviços publicados são integrados automaticamente.</p>}
            {selected === 'projects' && <p className="text-body-sm text-muted-foreground">Os trabalhos autorizados e publicados do portfólio são integrados automaticamente.</p>}
            {(['body', 'details', 'items'] as const).map((field, index) => <Textarea key={field} label={fieldLabels[selected][index]!} value={current[field]} maxLength={field === 'body' ? 1000 : 700} rows={4} disabled={disabled} onChange={(event) => change({ [field]: event.target.value })} />)}
            <div className="min-w-0"><h4 className="mb-2 text-h5">Fotografia</h4>
              <Suspense fallback={<LoadingState title="Preparando envio…" />}><ImageUploader value={current.image ? { ...current.image, fileId: current.image.id } : null} aspect={selected === 'cover' ? 16 / 9 : 4 / 3} onBusyChange={setImageBusy} onUpload={upload} onRemove={async () => change({ image: undefined })} /></Suspense>
            </div>
          </fieldset>
        </section>
      </div>}
    <AlertDialog open={confirmPublish} onOpenChange={setConfirmPublish}><AlertDialogContent><AlertDialogTitle>Publicar a apresentação?</AlertDialogTitle><AlertDialogDescription>Confirme que as informações, imagens e nomes de clientes e parceiros foram verificados e autorizados. A versão atual ficará disponível para todos os visitantes.</AlertDialogDescription><AlertDialogFooter><AlertDialogCancel>Cancelar</AlertDialogCancel><Button onClick={() => { setConfirmPublish(false); void persist(true).catch(() => {}) }}>Confirmar publicação</Button></AlertDialogFooter></AlertDialogContent></AlertDialog>
  </section>
}

export function InstitutionalAdminPage() {
  const [data, setData] = useState<EditorData | 'error' | null>(null)
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    let active = true
    async function load() {
      try {
        const [draft, published, settings] = await Promise.all([readInstitutional('draft'), readInstitutional(), readSettings(true)])
        const services = settings?.sections?.services !== false ? await listPublishedServices() : []
        if (active) setData({ draft, published, settings, services })
      } catch { if (active) setData('error') }
    }
    void load()
    return () => { active = false }
  }, [attempt])
  if (!data) return <LoadingState title="Carregando módulo institucional…" />
  if (data === 'error') return <ErrorState title="Não foi possível carregar a apresentação" action={<Button onClick={() => { setData(null); setAttempt((value) => value + 1) }}>Tentar novamente</Button>} />
  return <Editor initial={data} />
}
