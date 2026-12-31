import type { ComponentProps } from 'react'
import { Switch as SwitchPrimitive } from 'radix-ui'
import { cn } from '@/shared/lib/utils'

export function Switch({ className, ...props }: Omit<ComponentProps<typeof SwitchPrimitive.Root>, 'children'>) {
  return (
    <SwitchPrimitive.Root
      {...props}
      className={cn('group inline-flex h-11 min-w-12 shrink-0 items-center justify-center rounded-control disabled:opacity-55', className)}
    >
      <span className="flex h-6 w-11 items-center rounded-full border border-input bg-muted p-0.5 transition-colors duration-(--duration-switch) ease-(--ease-control) group-enabled:group-hover:border-interactive-border group-data-[state=checked]:border-control-selected group-data-[state=checked]:bg-control-selected group-aria-invalid:border-destructive-text">
        <SwitchPrimitive.Thumb className="block size-4 rounded-full bg-muted-foreground transition-transform duration-(--duration-switch) ease-(--ease-control) data-[state=checked]:translate-x-5 data-[state=checked]:bg-control-selected-foreground rtl:data-[state=checked]:-translate-x-5" />
      </span>
    </SwitchPrimitive.Root>
  )
}
