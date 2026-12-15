import type { ComponentProps } from 'react'
import { Check, Minus } from 'lucide-react'
import { Checkbox as CheckboxPrimitive } from 'radix-ui'
import { cn } from '@/shared/lib/utils'

export function Checkbox({ className, ...props }: Omit<ComponentProps<typeof CheckboxPrimitive.Root>, 'children'>) {
  return (
    <CheckboxPrimitive.Root
      {...props}
      className={cn('group inline-flex size-11 shrink-0 items-center justify-center rounded-control enabled:cursor-pointer disabled:cursor-not-allowed disabled:opacity-55', className)}
    >
      <span className="flex size-5 items-center justify-center rounded-sm border border-input bg-surface text-secondary-foreground transition-colors duration-standard group-enabled:group-hover:border-secondary group-data-[state=checked]:border-secondary group-data-[state=checked]:bg-secondary group-data-[state=indeterminate]:border-secondary group-data-[state=indeterminate]:bg-secondary group-aria-invalid:border-destructive">
        <CheckboxPrimitive.Indicator className="group/indicator grid place-items-center">
          <Check aria-hidden="true" className="size-4 group-data-[state=indeterminate]/indicator:hidden" />
          <Minus aria-hidden="true" className="hidden size-4 group-data-[state=indeterminate]/indicator:block" />
        </CheckboxPrimitive.Indicator>
      </span>
    </CheckboxPrimitive.Root>
  )
}
