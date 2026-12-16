import type { ComponentProps } from 'react'
import { Check } from 'lucide-react'
import { DropdownMenu as MenuPrimitive } from 'radix-ui'
import { cn } from '@/shared/lib/utils'

export const DropdownMenu = MenuPrimitive.Root
export const DropdownMenuTrigger = MenuPrimitive.Trigger
export const DropdownMenuRadioGroup = MenuPrimitive.RadioGroup

const itemStyles = 'flex min-h-11 cursor-pointer items-center gap-2 rounded-md px-3 text-body-sm font-medium outline-none data-highlighted:bg-muted data-highlighted:ring-2 data-highlighted:ring-focus data-highlighted:ring-inset data-disabled:cursor-not-allowed data-disabled:opacity-55 [&_svg]:size-4 [&_svg]:shrink-0'

export function DropdownMenuContent({ className, sideOffset = 8, ...props }: ComponentProps<typeof MenuPrimitive.Content>) {
  return (
    <MenuPrimitive.Portal>
      <MenuPrimitive.Content
        {...props}
        sideOffset={sideOffset}
        collisionPadding={12}
        className={cn('z-60 max-h-(--radix-dropdown-menu-content-available-height) min-w-44 max-w-[min(24rem,var(--radix-dropdown-menu-content-available-width))] overflow-y-auto rounded-control border border-border bg-popover p-1 text-popover-foreground shadow-overlay theme-colors', className)}
      />
    </MenuPrimitive.Portal>
  )
}

export function DropdownMenuItem({ className, ...props }: ComponentProps<typeof MenuPrimitive.Item>) {
  return <MenuPrimitive.Item {...props} className={cn(itemStyles, className)} />
}

export function DropdownMenuRadioItem({ className, children, ...props }: ComponentProps<typeof MenuPrimitive.RadioItem>) {
  return (
    <MenuPrimitive.RadioItem {...props} className={cn(itemStyles, 'gap-3 data-[state=checked]:bg-muted', className)}>
      {children}
      <MenuPrimitive.ItemIndicator className="ms-auto text-interactive">
        <Check aria-hidden="true" />
      </MenuPrimitive.ItemIndicator>
    </MenuPrimitive.RadioItem>
  )
}

export function DropdownMenuSeparator({ className, ...props }: ComponentProps<typeof MenuPrimitive.Separator>) {
  return <MenuPrimitive.Separator {...props} className={cn('my-1 h-px bg-border', className)} />
}
