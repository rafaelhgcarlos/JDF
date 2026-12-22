import type { ReactNode } from 'react'
import { useId } from 'react'
import { ExternalLink, Images, LayoutGrid, MessageSquareQuote, Phone, Wrench, BriefcaseBusiness } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { Controller, useFormContext, useWatch } from 'react-hook-form'
import { Input } from '@/shared/ui/input'
import { Textarea } from '@/shared/ui/textarea'
import { Switch } from '@/shared/ui/switch'
import { formatContact } from './settings-model'
import type { SettingsForm } from './settings-model'
import { whatsappLink } from '@/modules/whatsapp/whatsapp'

export function FieldGroup({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return (
    <div className="grid min-w-0 gap-4 border-t border-border/65 py-5 first:border-0 first:pt-0 last:pb-0">
      <div>
        <h3 className="text-body font-semibold">{title}</h3>
        {description && <p className="mt-1 text-body-sm text-muted-foreground">{description}</p>}
      </div>
      {children}
    </div>
  )
}

export function TestLink({ href, children }: { href?: string; children: ReactNode }) {
  if (!href) return null
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 w-fit items-center gap-2 rounded-sm text-label font-semibold text-interactive hover:underline">
      {children}<ExternalLink aria-hidden="true" className="size-3.5" /><span className="sr-only"> (abre em nova aba)</span>
    </a>
  )
}

export function CompanyFields() {
  const { register, control, formState: { errors } } = useFormContext<SettingsForm>()
  const description = useWatch({ control, name: 'description' })
  const counter = useId()

  return (
    <div className="grid gap-4">
      <Input label="Nome da empresa" maxLength={120} className="max-w-lg" {...register('name')} error={errors.name?.message} />
      <div className="grid gap-2">
        <Textarea label="Descrição" rows={4} maxLength={8000} aria-describedby={counter}
          {...register('description')} error={errors.description?.message} />
        <span id={counter} className="justify-self-end text-caption tabular-nums text-muted-foreground">
          {description.length.toLocaleString('pt-BR')} / 8.000 caracteres
        </span>
      </div>
    </div>
  )
}

export function ContactFields() {
  const { register, control, getValues, setValue, formState: { errors } } = useFormContext<SettingsForm>()
  const whatsapp = whatsappLink(useWatch({ control, name: 'whatsapp' }))

  function contactField(name: 'phone' | 'whatsapp') {
    const field = register(name)
    return {
      ...field,
      onBlur: (event: Parameters<typeof field.onBlur>[0]) => {
        setValue(name, formatContact(getValues(name)), { shouldDirty: true, shouldValidate: true })
        void field.onBlur(event)
      },
    }
  }

  return (
    <>
      <FieldGroup title="Canais de atendimento" description="Inclua o DDD. Para números internacionais, use + e o código do país.">
        <div className="grid min-w-0 gap-x-4 gap-y-3 sm:grid-cols-2">
          <Input label="Telefone" type="tel" autoComplete="tel" maxLength={40}
            {...contactField('phone')} error={errors.phone?.message} />
          <div className="min-w-0">
            <Input label="WhatsApp" type="tel" maxLength={40} {...contactField('whatsapp')} error={errors.whatsapp?.message} />
            <TestLink href={whatsapp}>Testar WhatsApp</TestLink>
          </div>
        </div>
      </FieldGroup>
      <FieldGroup title="Perfis da loja" description="Cole os links HTTPS dos perfis oficiais.">
        <div className="grid min-w-0 gap-4 sm:grid-cols-2">
          <Input label="Instagram" type="url" maxLength={2048} {...register('socialLinks.instagram')} error={errors.socialLinks?.instagram?.message} />
          <Input label="Facebook" type="url" maxLength={2048} {...register('socialLinks.facebook')} error={errors.socialLinks?.facebook?.message} />
        </div>
      </FieldGroup>
    </>
  )
}

export function VisibilityFields() {
  const { control, formState: { isSubmitting } } = useFormContext<SettingsForm>()
  return (
    <ul className="divide-y divide-border/65">
      {visibilityOptions.map(({ field, title, description, icon: Icon }) => (
        <li key={field} className="flex min-h-17 items-center gap-3 py-2.5 sm:gap-4">
          <Icon aria-hidden="true" className="size-5 shrink-0 text-interactive" />
          <div className="min-w-0 flex-1">
            <label htmlFor={field} className="block text-label font-semibold">{title}</label>
            <p id={field + '-hint'} className="mt-0.5 text-body-sm text-muted-foreground">{description}</p>
          </div>
          <Controller name={field} control={control} render={({ field: input }) => (
            <Switch id={field} aria-describedby={field + '-hint'} name={input.name} ref={input.ref} checked={input.value}
              disabled={isSubmitting} onCheckedChange={input.onChange} onBlur={input.onBlur} />
          )} />
        </li>
      ))}
    </ul>
  )
}

const visibilityOptions: readonly { field: 'catalogEnabled' | `sections.${keyof SettingsForm['sections']}`; title: string; description: string; icon: LucideIcon }[] = [
  { field: 'catalogEnabled', title: 'Catálogo', description: 'Mostra o catálogo de produtos na vitrine.', icon: LayoutGrid },
  { field: 'sections.banners', title: 'Banners', description: 'Exibe os banners publicados.', icon: Images },
  { field: 'sections.services', title: 'Serviços', description: 'Exibe os serviços publicados.', icon: Wrench },
  { field: 'sections.portfolio', title: 'Portfólio', description: 'Exibe os trabalhos publicados.', icon: BriefcaseBusiness },
  { field: 'sections.testimonials', title: 'Depoimentos', description: 'Exibe os depoimentos publicados.', icon: MessageSquareQuote },
  { field: 'sections.contact', title: 'Contato', description: 'Exibe os contatos, o endereço, os horários e as redes sociais.', icon: Phone },
]
