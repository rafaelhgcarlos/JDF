import { Eye } from 'lucide-react'
import { useFormContext, useWatch } from 'react-hook-form'
import { BrandLogo } from '@/shared/ui/brand-logo'
import { Button } from '@/shared/ui/button'
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from '@/shared/ui/sheet'
import { BusinessContact } from './BusinessContact'
import { formToSettings } from './settings-model'
import type { SettingsForm } from './settings-model'

function PreviewContent() {
  const { control } = useFormContext<SettingsForm>()
  const settings = useWatch({ control, compute: formToSettings })
  const name = settings.name?.trim()
  return (
    <div className="mt-6 overflow-hidden rounded-panel border border-border text-foreground">
      <div className="on-brand grid gap-3 p-5 sm:p-6">
        <BrandLogo variant="orange" surface="institutional" size="sm" decorative />
        <h3 className="text-h4 wrap-anywhere">{name || 'JDF Materiais e Serviços Elétricos'}</h3>
        {settings.description?.trim() && <p className="whitespace-pre-line text-body-sm text-brand-muted wrap-anywhere">{settings.description}</p>}
      </div>
      <div className="grid gap-3 p-5 sm:p-6">
        <BusinessContact settings={settings} preview />
        {settings.catalogEnabled ? (
          <section className="grid gap-1 border-t border-border/65 pt-3">
            <h4 className="text-label">Catálogo</h4>
            <p className="text-body-sm text-muted-foreground">Produtos e disponibilidade sob consulta.</p>
          </section>
        ) : <p className="text-body-sm text-muted-foreground">O catálogo está oculto na vitrine.</p>}
      </div>
    </div>
  )
}

export function SettingsPreview() {
  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="outline" size="sm" aria-label="Visualizar prévia">
          <Eye aria-hidden="true" />
          <span className="sm:hidden">Prévia</span>
          <span className="hidden sm:inline">Visualizar prévia</span>
        </Button>
      </SheetTrigger>
      <SheetContent className="admin-palette sm:max-w-none lg:max-w-lg [padding-inline-start:max(1.25rem,env(safe-area-inset-left))]">
        <SheetTitle>Prévia pública</SheetTitle>
        <SheetDescription>Uma simulação da vitrine com os dados desta edição.</SheetDescription>
        <PreviewContent />
      </SheetContent>
    </Sheet>
  )
}
