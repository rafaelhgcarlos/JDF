import { AlignCenter, AlignLeft, AlignRight, CalendarClock, ImagePlus, SlidersHorizontal, Type } from 'lucide-react'
import { Button } from '@/shared/ui/button'
import { Input } from '@/shared/ui/input'
import { Textarea } from '@/shared/ui/textarea'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/shared/ui/tabs'
import { cn } from '@/shared/lib/utils'
import { bannerBackgrounds, bannerLimits } from './banner-model'
import type { BannerErrors, BannerFields } from './banner-model'
import { BannerDestinationPicker } from './BannerDestinationPicker'

export type PropertyTab = 'content' | 'appearance' | 'schedule'

export function propertyTabFor(field: keyof BannerFields): PropertyTab {
  if (field === 'startsAt' || field === 'endsAt') return 'schedule'
  if (field === 'alignment' || field === 'overlay' || field === 'image' || field === 'background') return 'appearance'
  return 'content'
}

type Props = {
  fields: BannerFields
  errors: BannerErrors
  tab: PropertyTab
  onTabChange: (tab: PropertyTab) => void
  onChange: <K extends keyof BannerFields>(field: K, value: BannerFields[K], grouped?: boolean) => void
  onPatch: (patch: Partial<BannerFields>) => void
  onFinishEdit: () => void
  onImage: (trigger: HTMLElement) => void
  whatsapp?: string
  settingsLoading: boolean
  catalogEnabled: boolean
  disabled: boolean
}

export function BannerProperties({ fields, errors, tab, onTabChange, onChange, onPatch, onFinishEdit, onImage, disabled,
  whatsapp, settingsLoading, catalogEnabled }: Props) {
  return <Tabs value={tab} onValueChange={(value) => onTabChange(value as PropertyTab)}>
    <TabsList className="grid w-full grid-cols-3 gap-0.5" aria-label="Propriedades do banner">
      <TabsTrigger value="content" className="flex min-w-0 flex-col items-center gap-1 px-1 py-2 text-caption"><Type aria-hidden="true" className="size-4" /> Conteúdo</TabsTrigger>
      <TabsTrigger value="appearance" className="flex min-w-0 flex-col items-center gap-1 px-1 py-2 text-caption"><SlidersHorizontal aria-hidden="true" className="size-4" /> Aparência</TabsTrigger>
      <TabsTrigger value="schedule" className="flex min-w-0 flex-col items-center gap-1 px-1 py-2 text-caption"><CalendarClock aria-hidden="true" className="size-4" /> Publicação</TabsTrigger>
    </TabsList>
    <fieldset disabled={disabled} className="min-w-0" onBlur={onFinishEdit}>
      <TabsContent value="content" className="space-y-4">
        <Input label="Título" name="banner-title" required value={fields.title} maxLength={bannerLimits.title} error={errors.title}
          placeholder="Uma chamada para sua vitrine" onChange={(event) => onChange('title', event.target.value, true)} />
        <Textarea label="Subtítulo" name="banner-subtitle" rows={3} value={fields.subtitle} maxLength={bannerLimits.subtitle} error={errors.subtitle}
          placeholder="Complemente a mensagem do banner" onChange={(event) => onChange('subtitle', event.target.value, true)} />
        <div className="space-y-3 border-t border-border pt-4">
          <h4 className="text-h6">Botão de ação</h4>
          <Input label="Texto do botão" name="banner-buttonLabel" maxLength={bannerLimits.buttonLabel} value={fields.buttonLabel}
            error={errors.buttonLabel} onChange={(event) => onChange('buttonLabel', event.target.value, true)} />
          <BannerDestinationPicker destination={fields.destination} whatsapp={whatsapp} settingsLoading={settingsLoading}
            catalogEnabled={catalogEnabled} error={errors.destination} onChange={(value, grouped) => onChange('destination', value, grouped)} />
        </div>
      </TabsContent>
      <TabsContent value="appearance" className="space-y-5">
        <div className="space-y-2">
          <h4 className="text-h6">Fotografia</h4>
          {fields.image ? <div className="overflow-hidden rounded-control border border-border">
            <img src={fields.image.url} alt={fields.image.alt} className="aspect-[5/2] w-full object-cover" />
          </div> : <div className="grid aspect-[5/2] place-items-center rounded-control border border-dashed border-input bg-background">
            <ImagePlus aria-hidden="true" className="size-7 text-interactive" />
          </div>}
          <Button variant="outline" className="w-full" onClick={(event) => onImage(event.currentTarget)}>
            <ImagePlus aria-hidden="true" /> {fields.image ? 'Substituir ou remover foto' : 'Adicionar foto'}
          </Button>
        </div>
        {!fields.image && <div className="space-y-2 border-t border-border pt-4">
          <h4 className="text-h6">Fundo do banner</h4>
          <div role="group" aria-label="Fundo do banner" className="grid grid-cols-3 gap-1.5">
            {bannerBackgrounds.map(({ value, label }) => <Button key={value} variant="outline" aria-pressed={fields.background === value}
              className={cn('min-h-15 flex-col gap-1 px-1 text-caption', fields.background === value && 'border-interactive-border bg-muted text-interactive ring-1 ring-interactive-border')}
              onClick={() => onChange('background', value)}>
              <span aria-hidden="true" data-background={value} className="banner-swatch h-5 w-10 rounded-sm border border-border" />{label}
            </Button>)}
          </div>
          {errors.background && <p role="alert" className="text-body-sm text-destructive-text">{errors.background}</p>}
        </div>}
        <div className="space-y-2 border-t border-border pt-4">
          <h4 className="text-h6">Posição do conteúdo</h4>
          <div role="group" aria-label="Posição do conteúdo" className="grid grid-cols-3 gap-1">
            {([{ value: 'left', icon: AlignLeft, label: 'Esquerda' }, { value: 'center', icon: AlignCenter, label: 'Centro' }, { value: 'right', icon: AlignRight, label: 'Direita' }] as const)
              .map(({ value, icon: Icon, label }) => <Button key={value} variant="outline" aria-pressed={fields.alignment === value}
                className={cn('min-h-15 flex-col gap-1 px-1 text-caption', fields.alignment === value && 'border-interactive-border bg-muted text-interactive ring-1 ring-interactive-border')}
                onClick={() => onChange('alignment', value)}><Icon aria-hidden="true" /> {label}</Button>)}
          </div>
          {errors.alignment && <p role="alert" className="text-body-sm text-destructive-text">{errors.alignment}</p>}
        </div>
        <label className="grid gap-1.5 text-label font-semibold">
          <span className="flex items-center justify-between gap-2">Intensidade do gradiente <span className="tabular-nums text-interactive">{fields.overlay}%</span></span>
          <input name="banner-overlay" type="range" min={0} max={100} step={1} value={fields.overlay} className="min-h-11 w-full accent-primary"
            onChange={(event) => onChange('overlay', Number(event.target.value), true)} />
        </label>
        <p className="text-caption text-muted-foreground">A área atrás do texto mantém contraste para facilitar a leitura.</p>
      </TabsContent>
      <TabsContent value="schedule" className="space-y-4">
        <div className="flex gap-2 rounded-control bg-muted px-3 py-3">
          <CalendarClock aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-interactive" />
          <p className="text-body-sm">Horário de São Paulo (Brasília). O banner fica visível a partir do início e sai da vitrine ao terminar o período.</p>
        </div>
        <Input label="Início da publicação" name="banner-startsAt" type="datetime-local" step={60} value={fields.startsAt}
          error={errors.startsAt} onChange={(event) => onChange('startsAt', event.target.value, true)} />
        <Input label="Término da publicação" name="banner-endsAt" type="datetime-local" step={60} value={fields.endsAt}
          error={errors.endsAt} onChange={(event) => onChange('endsAt', event.target.value, true)} />
        <p className="text-body-sm text-muted-foreground">Preencha as duas datas para agendar ou deixe ambas vazias para exibição contínua.</p>
        {(fields.startsAt || fields.endsAt) && <Button variant="outline" className="w-full" onClick={() => onPatch({ startsAt: '', endsAt: '' })}>Limpar agendamento</Button>}
      </TabsContent>
    </fieldset>
  </Tabs>
}
