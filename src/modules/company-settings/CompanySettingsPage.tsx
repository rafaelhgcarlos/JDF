import { useEffect, useId, useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { Building2, Check, ChevronDown, Clock3, Eye, MapPin, Phone, Save } from 'lucide-react'
import { AnimatePresence, useReducedMotion } from 'motion/react'
import * as m from 'motion/react-m'
import { FormProvider, useForm } from 'react-hook-form'
import type { FieldErrors, FieldPath } from 'react-hook-form'
import { cn } from '@/shared/lib/utils'
import { Button } from '@/shared/ui/button'
import { ErrorState } from '@/shared/ui/feedback'
import { fieldControlClass } from '@/shared/ui/field'
import { Skeleton } from '@/shared/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/shared/ui/tabs'
import { useUnsavedChanges } from '@/modules/admin-panel/unsaved-changes'
import { ContactFields, CompanyFields, VisibilityFields } from './settings-fields'
import { LocationFields } from './LocationFields'
import { HoursFields } from './HoursFields'
import { SettingsPreview } from './SettingsPreview'
import { formToSettings, settingsSchema, settingsToForm } from './settings-model'
import type { SettingsForm, SettingsValues } from './settings-model'
import { readSettings, saveSettings, SettingsConflict } from './settings-store'

const categories = [
  { id: 'general', title: 'Geral', icon: Building2, Component: CompanyFields,
    description: 'Defina como a empresa é apresentada na vitrine.', fields: ['name', 'description'] },
  { id: 'contact', title: 'Contato e redes sociais', icon: Phone, Component: ContactFields,
    description: 'Informe onde os clientes podem falar com a loja.', fields: ['phone', 'whatsapp', 'socialLinks'] },
  { id: 'location', title: 'Localização', icon: MapPin, Component: LocationFields,
    description: 'Ajude os clientes a encontrar o endereço da loja.', fields: ['addressMode', 'structuredAddress', 'legacyAddress', 'mapUrl'] },
  { id: 'hours', title: 'Horários de funcionamento', icon: Clock3, Component: HoursFields,
    description: 'Defina o atendimento e os intervalos de cada dia.', fields: ['hoursMode', 'week', 'legacyHours'] },
  { id: 'visibility', title: 'Visibilidade da vitrine', icon: Eye, Component: VisibilityFields,
    description: 'Escolha quais seções publicadas ficam visíveis para os visitantes.', fields: ['catalogEnabled', 'sections'] },
] as const satisfies readonly { fields: readonly (keyof SettingsForm)[]; id: string; title: string; description: string; icon: typeof Building2; Component: () => React.JSX.Element }[]

type Category = typeof categories[number]['id']

function firstFieldError(value: unknown, path: string): FieldPath<SettingsForm> | undefined {
  if (!value || typeof value !== 'object') return
  if ('message' in value && typeof value.message === 'string') return path as FieldPath<SettingsForm>
  for (const [key, child] of Object.entries(value)) {
    if (key === 'ref' || key === 'types') continue
    const field = firstFieldError(child, path + '.' + key)
    if (field) return field
  }
}

function useKeyboardInset() {
  const [inset, setInset] = useState(0)
  useEffect(() => {
    const viewport = window.visualViewport
    if (!viewport) return
    function update() {
      const available = window.visualViewport
      if (!available) return
      const gap = window.innerHeight - available.height - available.offsetTop
      setInset(window.innerWidth < 1024 && available.scale === 1 && gap > 120 ? gap : 0)
    }
    viewport.addEventListener('resize', update)
    viewport.addEventListener('scroll', update)
    window.addEventListener('resize', update)
    return () => {
      viewport.removeEventListener('resize', update)
      viewport.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [])
  return inset
}

function SaveBar({ dirty, busy, onDiscard }: { dirty: boolean; busy: boolean; onDiscard: () => void }) {
  const reduced = useReducedMotion()
  const inset = useKeyboardInset()

  return (
    <AnimatePresence>
      {dirty && (
        <m.div
          role="region" aria-label="Alterações não salvas"
          initial={reduced ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduced ? { opacity: 0 } : { opacity: 0, y: 8 }}
          transition={{ duration: reduced ? 0 : 0.18 }}
          style={inset ? { bottom: inset + 8 } : undefined}
          className="fixed inset-x-3 bottom-[calc(4.25rem+env(safe-area-inset-bottom))] z-35 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-panel border border-border bg-surface-elevated px-3 py-2 shadow-overlay sm:inset-x-auto sm:end-5 sm:w-fit sm:px-4 lg:bottom-[max(1.25rem,env(safe-area-inset-bottom))] lg:end-8 [margin-inline:env(safe-area-inset-left)_env(safe-area-inset-right)]"
        >
          <div className="flex min-h-8 items-center gap-2 text-body-sm font-semibold">
            <span aria-hidden="true" className="size-2 rounded-full bg-primary" /> Alterações não salvas
          </div>
          <div className="ms-auto flex flex-wrap gap-1">
            <Button variant="ghost" size="sm" disabled={busy} onClick={onDiscard}>Descartar</Button>
            <Button type="submit" size="sm" loading={busy}>
              {!busy && <Save aria-hidden="true" />}
              {busy ? 'Salvando…' : 'Salvar alterações'}
            </Button>
          </div>
        </m.div>
      )}
    </AnimatePresence>
  )
}

function SettingsEditor({ initial }: { initial: SettingsValues | null }) {
  const [original, setOriginal] = useState(initial)
  const [category, setCategory] = useState<Category>('general')
  const [pendingFocus, setPendingFocus] = useState<FieldPath<SettingsForm>>()
  const [status, setStatus] = useState('')
  const form = useForm<SettingsForm>({
    defaultValues: settingsToForm(initial), resolver: zodResolver(settingsSchema), shouldFocusError: false,
    mode: 'onBlur',
  })
  const { reset, handleSubmit, setError, setFocus, formState: { errors, isDirty, isSubmitting } } = form
  const reduced = useReducedMotion()
  const picker = useId()

  useEffect(() => {
    if (!pendingFocus || isSubmitting) return
    setFocus(pendingFocus)
    document.activeElement?.scrollIntoView?.({ block: 'center' })
  }, [category, isSubmitting, pendingFocus, setFocus])

  function invalid(fields: FieldErrors<SettingsForm>) {
    for (const entry of categories) {
      for (const root of entry.fields) {
        const input = firstFieldError(fields[root], root)
        if (!input) continue
        setCategory(entry.id)
        setPendingFocus(input)
        setError('root.save', { message: 'Revise os campos destacados antes de salvar.' })
        return
      }
    }
  }

  async function persist(values: SettingsForm) {
    const next = formToSettings(values)
    setStatus('')
    try {
      await saveSettings(next, original)
      setOriginal(next)
      reset(settingsToForm(next))
      setStatus('Configurações salvas.')
    } catch (error) {
      setError('root.save', {
        message: error instanceof SettingsConflict ? error.message : 'Não foi possível salvar. Seus dados continuam no formulário. Tente novamente.',
      })
      throw error
    }
  }

  useUnsavedChanges(isDirty, () => handleSubmit(persist, (fields) => {
    invalid(fields)
    throw new Error('Corrija os campos indicados antes de salvar.')
  })())

  const entry = categories.find(({ id }) => id === category) ?? categories[0]
  const Panel = entry.Component

  function selectCategory(next: string) {
    const destination = categories.find(({ id }) => id === next)
    if (!destination) return
    setPendingFocus(undefined)
    setCategory(destination.id)
  }

  return (
    <FormProvider {...form}>
      <form noValidate onSubmit={(event) => {
        setStatus('')
        setPendingFocus(undefined)
        void handleSubmit(persist, invalid)(event).catch(() => {})
      }} className={cn('mx-auto grid min-w-0 max-w-6xl gap-4', isDirty && 'pb-28 sm:pb-16')}>
        <header className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 sm:gap-x-4">
          <h2 className="text-2xl tracking-tight sm:text-[1.75rem]">Configurações<span className="sr-only sm:not-sr-only"> da loja</span></h2>
          <div className="row-span-1 sm:row-span-2 sm:self-start"><SettingsPreview /></div>
          <p className="col-span-2 text-body-sm text-muted-foreground sm:col-span-1">Atualize os dados da sua vitrine.</p>
        </header>

        {errors.root?.save?.message && (
          <p role="alert" className="rounded-control bg-destructive-surface px-4 py-3 text-body-sm font-medium text-destructive-text">{errors.root.save.message}</p>
        )}
        <p role="status" className={cn('text-body-sm font-medium text-success', (!status || isDirty) && 'sr-only')}>
          {!isDirty && status}
        </p>

        <Tabs value={category} onValueChange={selectCategory} orientation="vertical"
          className="min-w-0 rounded-panel border border-border/75 bg-surface shadow-raised lg:grid lg:min-h-[26rem] lg:grid-cols-[13.75rem_minmax(0,1fr)]">
          <div className="rounded-t-panel border-b border-border px-4 py-3 bg-navigation-surface theme-colors sm:px-6 lg:hidden">
            <label htmlFor={picker} className="sr-only">Categoria das configurações</label>
            <div className="relative">
              <select id={picker} value={category} onChange={(event) => selectCategory(event.target.value)}
                className={cn(fieldControlClass, 'appearance-none pe-10 font-semibold')}>
                {categories.map(({ id, title }) => <option key={id} value={id}>{title}</option>)}
              </select>
              <ChevronDown aria-hidden="true" className="pointer-events-none absolute end-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            </div>
          </div>
          <div className="hidden min-w-0 rounded-s-panel border-e border-border bg-navigation-surface p-3 theme-colors lg:block">
            <TabsList aria-label="Categorias das configurações" className="w-full gap-1 rounded-none bg-transparent p-0">
              {categories.map(({ id, title, icon: Icon }) => (
                <TabsTrigger key={id} value={id}
                  className="relative isolate flex min-h-12 w-full min-w-0 items-center gap-2.5 overflow-hidden border-0 px-2.5 py-2 text-start text-body-sm enabled:hover:bg-navigation-selected data-[state=active]:bg-transparent data-[state=active]:font-bold">
                  {category === id && (
                    <m.span aria-hidden="true" initial={reduced ? false : { opacity: 0, x: -4 }}
                      animate={{ opacity: 1, x: 0 }} transition={{ duration: reduced ? 0 : 0.16 }}
                      className="absolute inset-0 -z-10 rounded-lg border-s-[3px] border-primary bg-navigation-selected" />
                  )}
                  <Icon aria-hidden="true" className="size-4 shrink-0 text-interactive" />
                  <span className="flex-1">{title}</span>
                  {category === id && <Check aria-hidden="true" className="size-4 shrink-0 text-interactive" />}
                </TabsTrigger>
              ))}
            </TabsList>
          </div>

          {categories.map(({ id }) => (
            <TabsContent key={id} value={id} tabIndex={-1} className="mt-0 min-w-0 px-4 py-5 sm:px-6 lg:px-8 lg:py-7">
              {id === category && (
                <m.div initial={reduced ? false : { opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: reduced ? 0 : 0.16 }} className="max-w-3xl">
                  <div className="mb-4 border-b border-border/65 pb-3 lg:mb-5 lg:pb-4">
                    <h3 className="sr-only text-2xl lg:not-sr-only">{entry.title}</h3>
                    <p className="text-body-sm text-muted-foreground lg:mt-1">{entry.description}</p>
                  </div>
                  <fieldset disabled={isSubmitting} className="min-w-0"><Panel /></fieldset>
                </m.div>
              )}
            </TabsContent>
          ))}
        </Tabs>

        <SaveBar dirty={isDirty} busy={isSubmitting} onDiscard={() => {
          reset(settingsToForm(original))
          setStatus('Alterações descartadas.')
        }} />
      </form>
    </FormProvider>
  )
}

function SettingsLoading() {
  return (
    <div role="status" className="mx-auto grid max-w-6xl gap-4">
      <span className="sr-only">Carregando configurações…</span>
      <Skeleton className="h-8 w-56" />
      <div className="min-h-80 rounded-panel border border-border/75 bg-surface p-6 sm:p-8">
        <Skeleton className="h-7 w-44" />
        <Skeleton className="mt-6 h-11 w-full max-w-lg" />
        <Skeleton className="mt-6 h-28 w-full max-w-2xl" />
      </div>
    </div>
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
  if (!result) return <SettingsLoading />
  return <SettingsEditor initial={result.settings} />
}
