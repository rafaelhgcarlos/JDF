import { Monitor, Moon, Sun } from 'lucide-react'
import { AnimatePresence, LazyMotion, domAnimation, useReducedMotion } from 'motion/react'
import * as m from 'motion/react-m'
import { useTheme } from '@/shared/theme/theme-context'
import type { ThemePreference } from '@/shared/theme/theme-preference'
import { cn } from '@/shared/lib/utils'
import { IconButton } from './button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger } from './dropdown-menu'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from './tooltip'

const options = [
  { value: 'light', label: 'Claro', icon: Sun },
  { value: 'dark', label: 'Escuro', icon: Moon },
  { value: 'system', label: 'Sistema', icon: Monitor },
] as const satisfies ReadonlyArray<{ value: ThemePreference; label: string; icon: typeof Sun }>

export function ThemeSelector({ className }: { className?: string }) {
  const { preference, resolvedTheme, setPreference } = useTheme()
  const { icon: Icon, label } = options.find(({ value }) => value === preference) ?? options[2]
  const effectiveLabel = resolvedTheme === 'dark' ? 'escuro' : 'claro'
  const description = preference === 'system' ? `Tema selecionado: Sistema (${effectiveLabel})` : `Tema selecionado: ${label}`
  const reduceMotion = useReducedMotion()
  const transition = { duration: reduceMotion ? 0 : 0.18 }

  return (
    <LazyMotion features={domAnimation}>
      <TooltipProvider delayDuration={300}>
        <DropdownMenu modal={false}>
          <Tooltip>
            <TooltipTrigger asChild>
              <DropdownMenuTrigger asChild>
                <IconButton label="Alterar tema" aria-description={description} className={cn('shrink-0 bg-transparent [&_svg]:size-5', className)}>
                  <span aria-hidden="true" className="relative size-5">
                    <AnimatePresence initial={false}>
                      <m.span
                        key={preference}
                        className="absolute inset-0"
                        initial={reduceMotion ? false : { opacity: 0, rotate: -15, scale: 0.8 }}
                        animate={{ opacity: 1, rotate: 0, scale: 1 }}
                        exit={{ opacity: 0, rotate: 15, scale: 0.8 }}
                        transition={transition}
                      >
                        <Icon />
                      </m.span>
                    </AnimatePresence>
                  </span>
                </IconButton>
              </DropdownMenuTrigger>
            </TooltipTrigger>
            <TooltipContent>Alterar tema</TooltipContent>
          </Tooltip>
          <DropdownMenuContent asChild align="end" aria-label="Tema" className="w-45 min-w-0 max-w-(--radix-dropdown-menu-content-available-width) origin-(--radix-dropdown-menu-content-transform-origin) rounded-[14px] p-1.5 shadow-raised">
            <m.div initial={reduceMotion ? false : { opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} transition={transition}>
              <DropdownMenuRadioGroup value={preference} onValueChange={(value) => {
                const option = options.find((entry) => entry.value === value)
                if (option) setPreference(option.value)
              }}>
                {options.map(({ value, label: optionLabel, icon: OptionIcon }) => (
                  <DropdownMenuRadioItem key={value} value={value}>
                    <OptionIcon aria-hidden="true" /> {optionLabel}
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            </m.div>
          </DropdownMenuContent>
        </DropdownMenu>
      </TooltipProvider>
    </LazyMotion>
  )
}
