import { useEffect, useId, useState } from 'react'
import type { ReactNode } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { Building2, Clock3, Eye, Link2, MapPin, Phone, Save, Undo2 } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { Controller, FormProvider, useForm, useFormContext, useWatch } from 'react-hook-form'
import { Button } from '@/shared/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/ui/card'
import { EmptyState, ErrorState, LoadingState } from '@/shared/ui/feedback'
import { FieldFrame, fieldControlClass, useField } from '@/shared/ui/field'
import { Input } from '@/shared/ui/input'
import { Textarea } from '@/shared/ui/textarea'
import { Switch } from '@/shared/ui/switch'
import { useUnsavedChanges } from '@/modules/admin-panel/unsaved-changes'
import { days, formatContact, formToSettings, publicSections, settingsSchema, settingsToForm } from './settings-model'
import { safeHttps } from './settings-links'
import type { SettingsForm, SettingsValues } from './settings-model'
import { readSettings, saveSettings, SettingsConflict } from './settings-store'
import { BusinessContact } from './BusinessContact'

function SettingsCard({ title, icon: Icon, description, children }: {
  title: string; icon: LucideIcon; description?: string; children: ReactNode
}) {
  const id = useId()
  return (
    <Card role="region" aria-labelledby={id}>
      <CardHeader>
        <div className="flex items-center gap-3">
          <span className="grid size-9 shrink-0 place-items-center rounded-control bg-muted text-interactive">
            <Icon aria-hidden="true" className="size-4" />
          </span>
          <CardTitle id={id} as="h2">{title}</CardTitle>
        </div>
        {description && <CardDescription>{description}</CardDescription>}
      </CardHeader>
      <CardContent className="grid gap-4">{children}</CardContent>
    </Card>
  )
}

function HoursFields() {
  const { register, control, setValue, formState: { errors } } = useFormContext<SettingsForm>()
  const [mode, legacyHours] = useWatch({ control, name: ['hoursMode', 'legacyHours'] })
  if (mode === 'text') return (
    <>
      <Textarea label="Horários em texto" hint="Texto registrado anteriormente." maxLength={500}
        {...register('legacyHours')} error={errors.legacyHours?.message} />
      <Button variant="outline" className="justify-self-start" onClick={() => setValue('hoursMode', 'weekly', { shouldDirty: true })}>
        Substituir por horários por dia
      </Button>
    </>
  )
  return (
    <>
      <div className="grid gap-2">
        {days.map((day, index) => (
          <ScheduleRow key={day} day={day} index={index} />
        ))}
      </div>
      {legacyHours && (
        <Button variant="outline" className="justify-self-start" onClick={() => setValue('hoursMode', 'text', { shouldDirty: true })}>
          Voltar aos horários em texto
        </Button>
      )}
    </>
  )
}

function ScheduleRow({ day, index }: { day: string; index: number }) {
  const { register, control, formState: { errors } } = useFormContext<SettingsForm>()
  const field = useField({ label: day })
  const open = useWatch({ control, name: `week.${index}.status` }) === 'open'
  return (
    <div className="grid min-w-0 gap-3 rounded-control border border-border p-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.65fr)] sm:items-start">
      <FieldFrame field={field}>
        <select className={fieldControlClass} {...register(`week.${index}.status`)} {...field.inputProps}>
          <option value="unset">Não informado</option>
          <option value="open">Aberto</option>
          <option value="closed">Fechado</option>
        </select>
      </FieldFrame>
      {open && (
        <div className="grid min-w-0 grid-cols-2 gap-2">
          <Input type="time" label="Abertura" aria-label={`Abertura · ${day}`}
            {...register(`week.${index}.opens`)} error={errors.week?.[index]?.opens?.message} />
          <Input type="time" label="Fechamento" aria-label={`Fechamento · ${day}`}
            {...register(`week.${index}.closes`)} error={errors.week?.[index]?.closes?.message} />
        </div>
      )}
    </div>
  )
}

function VisibilitySwitch({ label, field }: { label: string; field: 'catalogEnabled' | `sections.${keyof typeof publicSections}` }) {
  const { control, formState: { isSubmitting } } = useFormContext<SettingsForm>()
  const id = useId()
  return (
    <div className="flex min-h-12 items-center justify-between gap-4 border-b border-border last:border-0">
      <label htmlFor={id} className="text-label font-medium">{label}</label>
      <Controller name={field} control={control} render={({ field: controlField }) => (
        <Switch id={id} name={controlField.name} ref={controlField.ref} checked={controlField.value} disabled={isSubmitting}
          onCheckedChange={controlField.onChange} onBlur={controlField.onBlur} />
      )} />
    </div>
  )
}

function PublicPreview() {
  const { control } = useFormContext<SettingsForm>()
  const settings = useWatch({ control, compute: formToSettings })
  const visibleContact = settings.sections?.contact !== false && Boolean(
    settings.phone || settings.whatsapp || settings.address || settings.hours || safeHttps(settings.mapUrl)
    || safeHttps(settings.socialLinks?.instagram) || safeHttps(settings.socialLinks?.facebook),
  )
  return (
    <SettingsCard title="Prévia pública" icon={Eye} description="Confira como os dados preenchidos aparecerão na vitrine após salvar.">
      {settings.name && <p className="font-heading text-h4 font-bold wrap-anywhere">{settings.name}</p>}
      {settings.description && <p className="whitespace-pre-line text-body-sm text-muted-foreground wrap-anywhere">{settings.description}</p>}
      <BusinessContact settings={settings} preview />
      {!settings.name && !settings.description && !visibleContact && (
        <EmptyState title="Nenhum dado público preenchido" />
      )}
      <p className="border-t border-border pt-4 text-body-sm font-semibold">
        Catálogo {settings.catalogEnabled ? 'visível na vitrine' : 'oculto na vitrine'}
      </p>
    </SettingsCard>
  )
}

function SettingsEditor({ initial }: { initial: SettingsValues | null }) {
  const [original, setOriginal] = useState(initial)
  const [saved, setSaved] = useState(false)
  const form = useForm<SettingsForm>({ defaultValues: settingsToForm(initial), resolver: zodResolver(settingsSchema) })
  const { register, getValues, setValue, reset, handleSubmit, setError, formState: { errors, isDirty, isSubmitting } } = form

  async function persist(values: SettingsForm) {
    const next = formToSettings(values)
    setSaved(false)
    try {
      await saveSettings(next, original)
      setOriginal(next)
      reset(settingsToForm(next))
      setSaved(true)
    } catch (error) {
      setError('root.save', {
        message: error instanceof SettingsConflict ? error.message : 'Não foi possível salvar. Seus dados continuam no formulário. Tente novamente.',
      })
      throw error
    }
  }

  useUnsavedChanges(isDirty, () => handleSubmit(persist, () => {
    throw new Error('Corrija os campos indicados antes de salvar.')
  })())

  function contactField(name: 'phone' | 'whatsapp') {
    const field = register(name)
    return {
      ...field,
      onBlur: (event: Parameters<typeof field.onBlur>[0]) => {
        setValue(name, formatContact(getValues(name)), { shouldDirty: true })
        void field.onBlur(event)
      },
    }
  }

  return (
    <FormProvider {...form}>
      <form noValidate onSubmit={(event) => {
        setSaved(false)
        void handleSubmit(persist)(event).catch(() => {})
      }} className="grid min-w-0 gap-5 pb-3 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div className="grid min-w-0 gap-4 sm:gap-5">
          <div>
            <h2 className="text-h3 lg:text-h2">Configurações da loja</h2>
            <p className="mt-2 text-body-sm text-muted-foreground">Preencha apenas os dados confirmados para publicar na vitrine.</p>
          </div>
          <fieldset disabled={isSubmitting} className="grid min-w-0 gap-4 sm:gap-5">
            <SettingsCard title="Empresa" icon={Building2}>
              <Input label="Nome da empresa" maxLength={120} {...register('name')} error={errors.name?.message} />
              <Textarea label="Descrição" maxLength={8000} {...register('description')} error={errors.description?.message} />
            </SettingsCard>
            <SettingsCard title="Contato" icon={Phone}>
              <div className="grid min-w-0 gap-4 sm:grid-cols-2">
                <Input label="Telefone" type="tel" autoComplete="tel" hint="Inclua o DDD." maxLength={40}
                  {...contactField('phone')} error={errors.phone?.message} />
                <Input label="WhatsApp" type="tel" hint="Inclua o DDD." maxLength={40}
                  {...contactField('whatsapp')} error={errors.whatsapp?.message} />
              </div>
            </SettingsCard>
            <SettingsCard title="Localização" icon={MapPin}>
              <Textarea label="Endereço" autoComplete="street-address" rows={2} maxLength={500}
                {...register('address')} error={errors.address?.message} />
              <Input label="Link do Google Maps" type="url" maxLength={2048} hint="Use o link HTTPS de compartilhamento."
                {...register('mapUrl')} error={errors.mapUrl?.message} />
            </SettingsCard>
            <SettingsCard title="Funcionamento" icon={Clock3} description="Informe abertura e fechamento ou marque os dias em que a loja fica fechada.">
              <HoursFields />
            </SettingsCard>
            <SettingsCard title="Redes sociais" icon={Link2}>
              <Input label="Instagram" type="url" maxLength={2048} {...register('socialLinks.instagram')} error={errors.socialLinks?.instagram?.message} />
              <Input label="Facebook" type="url" maxLength={2048} {...register('socialLinks.facebook')} error={errors.socialLinks?.facebook?.message} />
            </SettingsCard>
            <SettingsCard title="Visibilidade" icon={Eye} description="Escolha o que os visitantes podem consultar na vitrine.">
              <div className="grid">
                <VisibilitySwitch field="catalogEnabled" label="Catálogo" />
                {Object.entries(publicSections).map(([key, label]) => (
                  <VisibilitySwitch key={key} field={`sections.${key as keyof typeof publicSections}`} label={label} />
                ))}
              </div>
            </SettingsCard>
          </fieldset>
          <Card className="p-4">
            <div className="flex flex-wrap gap-2">
              <Button type="submit" loading={isSubmitting} disabled={!isDirty}>
                {!isSubmitting && <Save aria-hidden="true" />}{isSubmitting ? 'Salvando…' : 'Salvar alterações'}
              </Button>
              <Button variant="outline" disabled={!isDirty || isSubmitting} onClick={() => {
                reset(settingsToForm(original))
                setSaved(false)
              }}>
                <Undo2 aria-hidden="true" /> Descartar alterações
              </Button>
            </div>
            {errors.root?.save?.message && <p role="alert" className="mt-3 text-body-sm text-destructive-text">{errors.root.save.message}</p>}
            {saved && !isDirty && <p role="status" className="mt-3 text-body-sm text-success">Configurações salvas.</p>}
          </Card>
        </div>
        <aside className="min-w-0 xl:sticky xl:top-28 xl:self-start">
          <PublicPreview />
        </aside>
      </form>
    </FormProvider>
  )
}

export function CompanySettingsPage() {
  const [attempt, setAttempt] = useState(0)
  const [result, setResult] = useState<{ settings: SettingsValues | null } | 'error' | null>(null)
  useEffect(() => {
    let active = true
    void readSettings(true).then(
      (settings) => { if (active) setResult({ settings }) },
      () => { if (active) setResult('error') },
    )
    return () => { active = false }
  }, [attempt])

  if (result === 'error') return (
    <ErrorState title="Não foi possível carregar as configurações"
      action={<Button onClick={() => { setResult(null); setAttempt(attempt + 1) }}>Tentar novamente</Button>} />
  )
  if (!result) return <LoadingState title="Carregando configurações…" />
  return <SettingsEditor initial={result.settings} />
}
