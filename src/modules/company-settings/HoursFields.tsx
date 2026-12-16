import { useId, useState } from 'react'
import { Coffee, Copy } from 'lucide-react'
import { useFormContext, useWatch } from 'react-hook-form'
import { Button } from '@/shared/ui/button'
import { Checkbox } from '@/shared/ui/checkbox'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogTitle, DialogTrigger } from '@/shared/ui/dialog'
import { Input } from '@/shared/ui/input'
import { Switch } from '@/shared/ui/switch'
import { Textarea } from '@/shared/ui/textarea'
import { days } from './settings-model'
import type { SettingsForm } from './settings-model'

export function HoursFields() {
  const { control, register, setValue, formState: { errors } } = useFormContext<SettingsForm>()
  const [mode, legacy] = useWatch({ control, name: ['hoursMode', 'legacyHours'] })
  if (mode === 'text') return (
    <div className="grid gap-4">
      <Textarea label="Horários cadastrados" maxLength={500} {...register('legacyHours')} error={errors.legacyHours?.message} />
      <Button variant="outline" className="justify-self-start" onClick={() => setValue('hoursMode', 'weekly', { shouldDirty: true, shouldValidate: true })}>
        Editar por dia da semana
      </Button>
    </div>
  )
  return (
    <>
      <div className="divide-y divide-border/65">
        {days.map((day, index) => <ScheduleRow key={day} day={day} index={index} />)}
      </div>
      {legacy && <Button variant="ghost" onClick={() => setValue('hoursMode', 'text', { shouldDirty: true, shouldValidate: true })}>Voltar aos horários cadastrados</Button>}
    </>
  )
}

function CopySchedule({ index, day, enabled }: { index: number; day: string; enabled: boolean }) {
  const { getValues, setValue, formState: { isSubmitting } } = useFormContext<SettingsForm>()
  const [selected, setSelected] = useState<number[]>([])
  return (
    <Dialog onOpenChange={(open) => { if (open) setSelected([]) }}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm" disabled={!enabled} aria-label={`Copiar horários · ${day}`} className="justify-self-start px-2 text-[0.8125rem]">
          <Copy aria-hidden="true" /> Copiar horários
        </Button>
      </DialogTrigger>
      <DialogContent className="admin-palette">
        <DialogTitle>Copiar horários</DialogTitle>
        <DialogDescription>Escolha os dias que receberão os horários e o intervalo de {day.toLocaleLowerCase('pt-BR')}.</DialogDescription>
        <ul className="mt-4 divide-y divide-border/65">
          {days.map((target, position) => position !== index && (
            <li key={target}>
              <label className="flex min-h-11 items-center gap-2 text-label">
                <Checkbox checked={selected.includes(position)}
                  onCheckedChange={(checked) => setSelected((current) => checked === true ? [...current, position] : current.filter((item) => item !== position))} />
                {target}
              </label>
            </li>
          ))}
        </ul>
        <DialogFooter>
          <DialogClose asChild><Button variant="outline">Cancelar</Button></DialogClose>
          <DialogClose asChild>
            <Button disabled={!selected.length || isSubmitting} onClick={() => {
              const source = getValues(`week.${index}`)
              for (const target of selected) setValue(`week.${target}`, { ...source }, { shouldDirty: true, shouldValidate: true })
            }}>Aplicar horários</Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function ScheduleRow({ day, index }: { day: string; index: number }) {
  const { control, register, setValue, formState: { errors, isSubmitting } } = useFormContext<SettingsForm>()
  const id = useId()
  const entry = useWatch({ control, name: `week.${index}` })
  const issue = errors.week?.[index]
  const open = entry.status === 'open'
  const update = { shouldDirty: true, shouldValidate: true }
  const canCopy = Boolean(entry.opens && entry.closes && entry.opens < entry.closes &&
    (!entry.lunch || (entry.opens < entry.lunchStart && entry.lunchStart < entry.lunchEnd && entry.lunchEnd < entry.closes)))

  return (
    <div className="grid min-w-0 gap-x-5 gap-y-2 py-2.5 sm:grid-cols-[minmax(8rem,0.75fr)_minmax(0,1.6fr)] sm:py-3">
      <div className="flex min-h-11 min-w-0 items-center justify-between gap-3 sm:items-start">
        <div className="min-w-0 pt-1 sm:pt-1.5">
          <label htmlFor={id} className="block text-label font-semibold">{day}</label>
          <p className="text-caption text-muted-foreground">{open ? 'Aberto' : entry.status === 'closed' ? 'Fechado' : 'Não informado'}</p>
        </div>
        <Switch id={id} aria-label={`${day} · aberto ou fechado`} checked={open} disabled={isSubmitting}
          onCheckedChange={(checked) => setValue(`week.${index}.status`, checked ? 'open' : 'closed', update)} />
      </div>
      {open ? (
        <div className="grid min-w-0 gap-2 sm:gap-3">
          <div className="grid min-w-0 max-w-[23rem] grid-cols-2 gap-2 sm:gap-3">
            <Input type="time" label="Abertura" aria-label={`Abertura · ${day}`} {...register(`week.${index}.opens`)} error={issue?.opens?.message} />
            <Input type="time" label="Fechamento" aria-label={`Fechamento · ${day}`} {...register(`week.${index}.closes`)} error={issue?.closes?.message} />
          </div>
          {entry.lunch && (
            <div className="grid min-w-0 max-w-[23rem] grid-cols-2 gap-2 rounded-control bg-muted/55 p-2.5 sm:gap-3 sm:p-3">
              <Input type="time" label="Início do intervalo" aria-label={`Início do intervalo · ${day}`}
                {...register(`week.${index}.lunchStart`)} error={issue?.lunchStart?.message} />
              <Input type="time" label="Fim do intervalo" aria-label={`Fim do intervalo · ${day}`}
                {...register(`week.${index}.lunchEnd`)} error={issue?.lunchEnd?.message} />
            </div>
          )}
          <div className="flex flex-wrap items-center gap-x-2">
            <Button variant="ghost" size="sm" className="px-2 text-[0.8125rem]" onClick={() => setValue(`week.${index}.lunch`, !entry.lunch, update)}>
              <Coffee aria-hidden="true" /> {entry.lunch ? 'Remover intervalo' : 'Adicionar intervalo'}
            </Button>
            <CopySchedule index={index} day={day} enabled={canCopy} />
          </div>
        </div>
      ) : entry.status === 'unset' ? (
        <Button variant="ghost" size="sm" className="justify-self-start" onClick={() => setValue(`week.${index}.status`, 'closed', update)}>
          Marcar fechado<span className="sr-only"> · {day}</span>
        </Button>
      ) : null}
    </div>
  )
}
