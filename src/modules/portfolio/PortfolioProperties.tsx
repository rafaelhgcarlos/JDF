import { FileText, ImagePlus, Images } from 'lucide-react'
import { Checkbox } from '@/shared/ui/checkbox'
import { Input } from '@/shared/ui/input'
import { Select } from '@/shared/ui/select'
import { Textarea } from '@/shared/ui/textarea'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/shared/ui/tabs'
import { Button } from '@/shared/ui/button'
import { Spinner } from '@/shared/ui/spinner'
import { cn } from '@/shared/lib/utils'
import type { Service } from '@/modules/services/service-store'
import { photoSlots, portfolioLimits, slotsForLayout } from './portfolio-model'
import type { PortfolioErrors, PortfolioFields, PortfolioSlot } from './portfolio-model'

export type PortfolioPropertyTab = 'details' | 'captions'
export type RelatedServices = Service[] | 'error' | null

type Props = {
  fields: PortfolioFields
  errors: PortfolioErrors
  services: RelatedServices
  onRetryServices: () => void
  onChange: <K extends keyof PortfolioFields>(field: K, value: PortfolioFields[K]) => void
  onAltChange: (slot: PortfolioSlot, value: string) => void
  tab: PortfolioPropertyTab
  onTabChange: (value: PortfolioPropertyTab) => void
  selectedSlot: PortfolioSlot
  onSelectSlot: (slot: PortfolioSlot) => void
  disabled: boolean
}

export function PortfolioProperties({ fields, errors, services, onRetryServices, onChange, onAltChange, tab, onTabChange, selectedSlot, onSelectSlot, disabled }: Props) {
  const available = Array.isArray(services) ? services : []
  const missingService = fields.serviceId && !available.some(({ id }) => id === fields.serviceId)
  const slots = slotsForLayout(fields.layout)
  const slot = slots.includes(selectedSlot) ? selectedSlot : slots[0]
  const image = fields[slot]
  const caption = photoSlots[slot].caption
  return (
    <Tabs value={tab} onValueChange={(value) => onTabChange(value as PortfolioPropertyTab)}>
      <TabsList className="grid w-full grid-cols-2" aria-label="Dados do trabalho">
        <TabsTrigger value="details" className="flex items-center justify-center gap-2 px-2"><FileText aria-hidden="true" className="size-4" /> Detalhes</TabsTrigger>
        <TabsTrigger value="captions" className="flex items-center justify-center gap-2 px-2"><Images aria-hidden="true" className="size-4" /> Legendas</TabsTrigger>
      </TabsList>
      <fieldset disabled={disabled} className="min-w-0">
        <TabsContent value="details" className="space-y-3.5 pt-1">
          <Input label="Título do trabalho" id="portfolio-title" required maxLength={portfolioLimits.title} value={fields.title}
            error={errors.title} placeholder="Ex. Renovação de quadro elétrico" onChange={(event) => onChange('title', event.target.value)} />
          <Select label="Serviço relacionado" id="portfolio-serviceId" value={fields.serviceId} disabled={!Array.isArray(services)}
            error={errors.serviceId} onChange={(event) => onChange('serviceId', event.target.value)}>
            <option value="">Selecione um serviço</option>
            {missingService && <option value={fields.serviceId}>Serviço relacionado indisponível</option>}
            {available.map((service) => <option value={service.id} key={service.id}>
              {service.name}{service.status === 'ARCHIVED' ? ' (arquivado)' : service.status === 'DRAFT' ? ' (rascunho)' : ''}
            </option>)}
          </Select>
          {services === null && <p role="status" className="flex items-center gap-2 text-caption text-muted-foreground"><Spinner /> Carregando serviços…</p>}
          {services === 'error' && <div className="space-y-1">
            <p role="alert" className="text-body-sm text-destructive-text">Não foi possível carregar os serviços.</p>
            <Button variant="outline" onClick={onRetryServices}>Tentar novamente</Button>
          </div>}
          {Array.isArray(services) && !services.length && <p className="text-body-sm text-muted-foreground">Cadastre um serviço antes de publicar o trabalho.</p>}
          <Textarea label="Descrição" id="portfolio-description" rows={3} maxLength={portfolioLimits.description} value={fields.description}
            error={errors.description} placeholder="Descreva o trabalho realizado e o resultado." onChange={(event) => onChange('description', event.target.value)} />
          <div className="space-y-1 border-t border-border pt-3">
            <label htmlFor="portfolio-authorized" className="flex min-h-11 cursor-pointer items-start gap-1 rounded-control hover:bg-muted">
              <Checkbox id="portfolio-authorized" checked={fields.authorized} className="-ms-1"
                aria-invalid={Boolean(errors.authorized)} aria-describedby={errors.authorized ? 'portfolio-consent-error' : 'portfolio-consent-hint'}
                onCheckedChange={(checked) => onChange('authorized', checked === true)} />
              <span className="min-w-0 flex-1 py-1.5">
                <span className="block text-label font-semibold">Tenho autorização para usar estas fotos</span>
                <span id="portfolio-consent-hint" className="block text-caption text-muted-foreground">Obrigatória para publicar no site da JDF.</span>
              </span>
            </label>
            {errors.authorized && <p id="portfolio-consent-error" role="alert" className="ps-10 text-caption text-destructive-text">{errors.authorized}</p>}
          </div>
        </TabsContent>
        <TabsContent value="captions" className="space-y-4 pt-1">
          <div role="group" aria-label="Fotografia a descrever" className={cn('grid gap-2', slots.length > 1 && 'grid-cols-2')}>
            {slots.map((item) => <button key={item} type="button" disabled={disabled} aria-pressed={slot === item}
              className={cn('flex min-h-14 min-w-0 cursor-pointer items-center gap-2 rounded-control border border-border p-2 text-start text-label font-semibold hover:bg-muted', slot === item && 'border-interactive-border bg-muted text-interactive')}
              onClick={() => onSelectSlot(item)}>
              {fields[item] ? <img src={fields[item].url} alt="" className="size-10 shrink-0 rounded-md object-cover" /> : <span className="grid size-10 shrink-0 place-items-center rounded-md bg-background text-muted-foreground"><ImagePlus aria-hidden="true" className="size-5" /></span>}
              <span className="min-w-0 wrap-anywhere">{photoSlots[item].label}</span>
            </button>)}
          </div>
          {image ? <section aria-label={'Textos da foto: ' + photoSlots[slot].label} className="space-y-3.5">
            <Textarea label="Legenda" id={'portfolio-' + caption} rows={3} maxLength={portfolioLimits.caption}
              value={fields[caption]} error={errors[caption]} placeholder="Descreva o resultado ou o contexto da foto." hint="Aparece junto à fotografia na publicação." onChange={(event) => onChange(caption, event.target.value)} />
            <Textarea label="Texto alternativo" id={'portfolio-' + slot + '-alt'} rows={3} maxLength={portfolioLimits.alt}
              value={image.alt} required error={errors[slot]} hint="Descreva o que aparece na imagem para leitores de tela."
              onChange={(event) => onAltChange(slot, event.target.value)} />
          </section> : <p className="rounded-control bg-muted p-3 text-body-sm text-muted-foreground">Adicione a fotografia para escrever a legenda e o texto alternativo.</p>}
        </TabsContent>
      </fieldset>
    </Tabs>
  )
}
