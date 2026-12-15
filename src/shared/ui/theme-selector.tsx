import { useId } from 'react'
import { Check, Monitor, Moon, Sun } from 'lucide-react'
import { cn } from '@/shared/lib/utils'
import { useTheme } from '@/shared/theme/theme-context'
import { buttonVariants } from './button-variants'
import { Label } from './field'

const options = [
  { value: 'light', label: 'Claro', icon: Sun },
  { value: 'dark', label: 'Escuro', icon: Moon },
  { value: 'system', label: 'Sistema', icon: Monitor },
] as const

export function ThemeSelector({ className }: { className?: string }) {
  const id = useId()
  const labelId = `${id}-label`
  const { preference, resolvedTheme, setPreference } = useTheme()
  const effectiveLabel = resolvedTheme === 'dark' ? 'Escuro' : 'Claro'
  const currentLabel = preference === 'system' ? `Sistema (${effectiveLabel.toLowerCase()})` : effectiveLabel

  return (
    <div className={cn('grid w-fit max-w-full gap-1', className)}>
      <div className="flex flex-wrap items-center gap-x-2 text-caption text-muted-foreground">
        <span id={labelId} className="font-semibold">Aparência</span>
        <span role="status">{currentLabel}</span>
      </div>
      <div
        role="radiogroup"
        aria-labelledby={labelId}
        className="flex w-fit max-w-full flex-wrap gap-1 rounded-control border border-border bg-muted p-1 theme-colors"
      >
        {options.map(({ value, label, icon: Icon }) => {
          const selected = value === preference
          const inputId = `${id}-${value}`
          return (
            <div key={value} className="relative">
              <input
                id={inputId}
                name={id}
                type="radio"
                value={value}
                checked={selected}
                onChange={() => setPreference(value)}
                className="peer sr-only"
              />
              <Label
                htmlFor={inputId}
                className={cn(
                  buttonVariants({ size: 'sm', variant: 'ghost' }),
                  'relative cursor-pointer gap-1.5 px-2.5 text-muted-foreground hover:text-foreground peer-checked:border-input peer-checked:bg-surface peer-checked:text-foreground peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-focus sm:px-3',
                )}
              >
                <Icon aria-hidden="true" className={selected ? 'motion-safe:animate-theme-icon' : undefined} />
                {label}
                {selected && <Check aria-hidden="true" className="absolute end-0.5 top-0.5 size-3! text-interactive" />}
              </Label>
            </div>
          )
        })}
      </div>
    </div>
  )
}
