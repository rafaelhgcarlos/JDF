import { LayoutTemplate } from 'lucide-react'
import { Button } from '@/shared/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from '@/shared/ui/dialog'
import { BannerVisual } from './BannerVisual'
import type { BannerTemplate } from './banner-templates'

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  templates: BannerTemplate[]
  onSelect: (template: BannerTemplate) => void
  disabled: boolean
}

export function BannerTemplatePicker({ open, onOpenChange, templates, onSelect, disabled }: Props) {
  return <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogTrigger asChild>
      <Button variant="outline" size="sm" disabled={disabled}><LayoutTemplate aria-hidden="true" /> Modelos</Button>
    </DialogTrigger>
    <DialogContent className="max-w-4xl p-4 sm:p-6">
      <DialogTitle>Escolha um modelo</DialogTitle>
      <DialogDescription>Selecione um ponto de partida e personalize o banner na sequência.</DialogDescription>
      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
        {templates.map((template) => <button key={template.id} type="button" onClick={() => onSelect(template)}
          className="group min-w-0 overflow-hidden rounded-control border border-border bg-surface text-left shadow-raised hover:border-interactive-border hover:ring-1 hover:ring-interactive-border">
          <div aria-hidden="true" className="overflow-hidden"><BannerVisual banner={template.content} preview thumbnail device="desktop" /></div>
          <div className="space-y-1 p-2 sm:p-3">
            <p className="text-label font-bold text-foreground wrap-anywhere group-hover:text-interactive">{template.label}</p>
            <p className="text-caption text-muted-foreground wrap-anywhere">{template.description}</p>
          </div>
        </button>)}
      </div>
    </DialogContent>
  </Dialog>
}
