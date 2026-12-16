import { useEffect, useRef, useState } from 'react'
import { MapPin, Search } from 'lucide-react'
import { useFormContext, useWatch } from 'react-hook-form'
import { Button } from '@/shared/ui/button'
import { FieldFrame, fieldControlClass, useField } from '@/shared/ui/field'
import { Input } from '@/shared/ui/input'
import { Textarea } from '@/shared/ui/textarea'
import { FieldGroup, TestLink } from './settings-fields'
import { formatCep, states } from './settings-model'
import type { SettingsForm } from './settings-model'
import { safeHttps } from './settings-links'

const viaCepFields = { street: 'logradouro', neighborhood: 'bairro', city: 'localidade', state: 'uf' } as const

export function LocationFields() {
  const { register, control, setValue, getValues, setError, clearErrors, formState: { errors } } = useFormContext<SettingsForm>()
  const [mode, cep, mapUrl, legacy] = useWatch({ control, name: ['addressMode', 'structuredAddress.cep', 'mapUrl', 'legacyAddress'] })
  const [lookup, setLookup] = useState<{ kind: 'loading' | 'success' | 'error'; message: string }>()
  const pending = useRef<AbortController>(null)
  const cepField = register('structuredAddress.cep')
  const addressErrors = errors.structuredAddress
  const stateField = useField({ label: 'Estado', error: addressErrors?.state?.message })

  useEffect(() => () => pending.current?.abort(), [])

  async function findCep() {
    const digits = cep.replace(/\D/g, '')
    if (digits.length !== 8) {
      setError('structuredAddress.cep', { message: 'Informe os oito dígitos do CEP.' }, { shouldFocus: true })
      return
    }
    pending.current?.abort()
    const controller = new AbortController()
    pending.current = controller
    const previous = { ...getValues('structuredAddress') }
    clearErrors('structuredAddress.cep')
    setLookup({ kind: 'loading', message: 'Buscando endereço…' })
    try {
      const response = await fetch(`https://viacep.com.br/ws/${digits}/json/`, {
        signal: AbortSignal.any([controller.signal, AbortSignal.timeout(8000)]),
      })
      if (!response.ok) throw new Error()
      const data = await response.json() as Partial<Record<(typeof viaCepFields)[keyof typeof viaCepFields], unknown>> & { erro?: boolean | string }
      if (controller.signal.aborted || getValues('structuredAddress.cep') !== previous.cep) return
      if (data.erro === true || data.erro === 'true') {
        setLookup({ kind: 'error', message: 'CEP não encontrado. Confira o número ou preencha o endereço manualmente.' })
        return
      }
      const keys = Object.keys(viaCepFields) as (keyof typeof viaCepFields)[]
      let populated = false
      for (const key of keys) {
        const value = data[viaCepFields[key]]
        if (typeof value === 'string' && value.trim() && getValues(`structuredAddress.${key}`) === previous[key]) {
          setValue(`structuredAddress.${key}`, value.trim(), { shouldDirty: true, shouldValidate: true })
          populated = true
        }
      }
      setLookup(populated
        ? { kind: 'success', message: 'Confira os dados encontrados e complete o endereço.' }
        : { kind: 'error', message: 'Nenhum campo foi atualizado. Você pode completar o endereço manualmente.' })
    } catch {
      if (!controller.signal.aborted) setLookup({ kind: 'error', message: 'Não foi possível consultar o CEP. Preencha o endereço manualmente ou tente novamente.' })
    }
  }

  function switchMode(value: SettingsForm['addressMode']) {
    pending.current?.abort()
    setLookup(undefined)
    setValue('addressMode', value, { shouldDirty: true, shouldValidate: true })
  }

  return (
    <>
      <FieldGroup title="Endereço da loja">
        {mode === 'text' ? (
          <>
            <Textarea label="Endereço cadastrado" maxLength={500} {...register('legacyAddress')} error={errors.legacyAddress?.message} />
            <Button variant="outline" className="justify-self-start" onClick={() => switchMode('structured')}>Preencher endereço por campos</Button>
          </>
        ) : (
          <>
            <div className="grid min-w-0 grid-cols-[minmax(0,12rem)_auto] items-start justify-start gap-2 sm:gap-3">
              <Input inputMode="numeric" autoComplete="postal-code" label="CEP" maxLength={9} {...cepField} error={addressErrors?.cep?.message}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') {
                    event.preventDefault()
                    void findCep()
                  }
                }}
                onChange={(event) => {
                  pending.current?.abort()
                  setLookup(undefined)
                  event.target.value = formatCep(event.target.value)
                  void cepField.onChange(event)
                }} />
              <Button variant="outline" className="mt-7" loading={lookup?.kind === 'loading'} onClick={() => void findCep()}>
                {lookup?.kind !== 'loading' && <Search aria-hidden="true" />} Buscar CEP
              </Button>
            </div>
            {lookup && <p role={lookup.kind === 'error' ? 'alert' : 'status'} className={lookup.kind === 'error' ? 'text-body-sm text-destructive-text' : 'text-body-sm text-muted-foreground'}>{lookup.message}</p>}
            <div className="grid min-w-0 gap-4 sm:grid-cols-[minmax(0,1fr)_8rem]">
              <Input label="Rua" autoComplete="address-line1" maxLength={120} {...register('structuredAddress.street')} error={addressErrors?.street?.message} />
              <Input label="Número" maxLength={20} {...register('structuredAddress.number')} error={addressErrors?.number?.message} />
            </div>
            <div className="grid min-w-0 gap-4 sm:grid-cols-2">
              <Input label="Complemento" autoComplete="address-line2" maxLength={80} {...register('structuredAddress.extra')} error={addressErrors?.extra?.message} />
              <Input label="Bairro" maxLength={70} {...register('structuredAddress.neighborhood')} error={addressErrors?.neighborhood?.message} />
            </div>
            <div className="grid min-w-0 grid-cols-[minmax(0,1fr)_6rem] gap-3 sm:grid-cols-[minmax(0,1fr)_8rem]">
              <Input label="Cidade" autoComplete="address-level2" maxLength={70} {...register('structuredAddress.city')} error={addressErrors?.city?.message} />
              <FieldFrame field={stateField}>
                <select className={fieldControlClass} autoComplete="address-level1" {...register('structuredAddress.state')} {...stateField.inputProps}>
                  <option value="">UF</option>
                  {states.map((state) => <option key={state} value={state}>{state}</option>)}
                </select>
              </FieldFrame>
            </div>
            {legacy && <Button variant="ghost" className="justify-self-start" onClick={() => switchMode('text')}>Voltar ao endereço cadastrado</Button>}
          </>
        )}
      </FieldGroup>
      <FieldGroup title="Google Maps">
        <Input label="Link de compartilhamento" type="url" maxLength={2048} leading={<MapPin aria-hidden="true" className="size-4" />}
          {...register('mapUrl')} error={errors.mapUrl?.message} />
        <TestLink href={safeHttps(mapUrl)}>Testar localização</TestLink>
      </FieldGroup>
    </>
  )
}
