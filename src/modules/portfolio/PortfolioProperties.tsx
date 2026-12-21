import { FileText, Images, ShieldCheck } from 'lucide-react'
import { Checkbox } from '@/shared/ui/checkbox'
import { Input } from '@/shared/ui/input'
import { Select } from '@/shared/ui/select'
import { Textarea } from '@/shared/ui/textarea'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/shared/ui/tabs'
import { Button } from '@/shared/ui/button'
import { Spinner } from '@/shared/ui/spinner'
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
  disabled: boolean
}

export function PortfolioProperties({ fields, errors, services, onRetryServices, onChange, onAltChange, tab, onTabChange, disabled }: Props) {
  const available = Array.isArray(services) ? services : []
  const missingService = fields.serviceId && !available.some(({ id }) => id === fields.serviceId)
  return <aside aria-label="Propriedades do trabalho" className="min-w-0 rounded-panel border border-border bg-surface p-4 shadow-raised sm:p-5">
    <h3 className="mb-3 text-h5">Dados da publicação</h3>
    <Tabs value={tab} onValueChange={(value) => onTabChange(value as PortfolioPropertyTab)}>
      <TabsList className="grid w-full grid-cols-2" aria-label="Dados do trabalho">
        <TabsTrigger value="details" className="flex items-center justify-center gap-2 px-2"><FileText aria-hidden="true" className="size-4" /> Detalhes</TabsTrigger>
        <TabsTrigger value="captions" className="flex items-center justify-center gap-2 px-2"><Images aria-hidden="true" className="size-4" /> Legendas</TabsTrigger>
      </TabsList>
      <fieldset disabled={disabled} className="min-w-0">
        <TabsContent value="details" className="space-y-4">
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
          <Textarea label="Descrição" id="portfolio-description" rows={5} maxLength={portfolioLimits.description} value={fields.description}
            error={errors.description} placeholder="Descreva o trabalho realizado e o resultado." onChange={(event) => onChange('description', event.target.value)} />
          <div className="space-y-2 border-t border-border pt-4">
            <div className="flex items-center gap-2"><ShieldCheck aria-hidden="true" className="size-5 text-interactive" /><h4 className="text-h6">Autorização de uso</h4></div>
            <label htmlFor="portfolio-authorized" className="flex min-h-11 cursor-pointer items-start gap-1 rounded-control border border-border bg-background p-2">
              <Checkbox id="portfolio-authorized" checked={fields.authorized}
                aria-invalid={Boolean(errors.authorized)} aria-describedby={errors.authorized ? 'portfolio-consent-error' : 'portfolio-consent-hint'}
                onCheckedChange={(checked) => onChange('authorized', checked === true)} />
              <span className="min-w-0 flex-1 self-center text-body-sm font-semibold">Confirmo que tenho autorização para divulgar estas imagens no site da JDF.</span>
            </label>
            <p id="portfolio-consent-hint" className="text-caption text-muted-foreground">Obrigatória para publicar. Guarde os comprovantes separadamente.</p>
            {errors.authorized && <p id="portfolio-consent-error" role="alert" className="text-body-sm text-destructive-text">{errors.authorized}</p>}
          </div>
        </TabsContent>
        <TabsContent value="captions" className="space-y-5">
          {slotsForLayout(fields.layout).map((slot, index) => {
            const image = fields[slot]
            const caption = photoSlots[slot].caption
            return <section key={slot} className={index ? 'space-y-3 border-t border-border pt-4' : 'space-y-3'}>
              <div className="flex items-center gap-3">
                {image && <img src={image.url} alt="" className="size-12 rounded-control object-cover" />}
                <h4 className="text-h6">{photoSlots[slot].label}</h4>
              </div>
              {image ? <>
                <Textarea label="Legenda" id={'portfolio-' + caption} rows={2} maxLength={portfolioLimits.caption}
                  value={fields[caption]} error={errors[caption]} placeholder="O que esta foto apresenta?" onChange={(event) => onChange(caption, event.target.value)} />
                <Textarea label="Texto alternativo" id={'portfolio-' + slot + '-alt'} rows={2} maxLength={portfolioLimits.alt}
                  value={image.alt} required error={errors[slot]} hint="Descreva a imagem para leitores de tela."
                  onChange={(event) => onAltChange(slot, event.target.value)} />
              </> : <p className="text-body-sm text-muted-foreground">Adicione a fotografia para preencher sua legenda e descrição acessível.</p>}
            </section>
          })}
        </TabsContent>
      </fieldset>
    </Tabs>
  </aside>
}
