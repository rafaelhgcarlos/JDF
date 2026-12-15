import type { ComponentProps } from 'react'
import { Tooltip as TooltipPrimitive } from 'radix-ui'
import { cn } from '@/shared/lib/utils'

export const TooltipProvider = TooltipPrimitive.Provider
export const Tooltip = TooltipPrimitive.Root
export const TooltipTrigger = TooltipPrimitive.Trigger

export function TooltipContent({ className, sideOffset = 6, ...props }: ComponentProps<typeof TooltipPrimitive.Content>) {
  return (
    <TooltipPrimitive.Portal>
      <TooltipPrimitive.Content
        {...props}
        sideOffset={sideOffset}
        collisionPadding={12}
        className={cn('z-60 max-w-[min(16rem,var(--radix-tooltip-content-available-width))] rounded-control bg-brand-deep px-3 py-2 text-caption text-on-brand shadow-raised', className)}
      />
    </TooltipPrimitive.Portal>
  )
}
