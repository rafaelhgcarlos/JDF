import type { ComponentProps } from 'react'
import { Tabs as TabsPrimitive } from 'radix-ui'
import { cn } from '@/shared/lib/utils'

export const Tabs = TabsPrimitive.Root

export function TabsList({ className, ...props }: ComponentProps<typeof TabsPrimitive.List>) {
  return <TabsPrimitive.List {...props} className={cn('flex w-fit max-w-full flex-wrap gap-1 rounded-control bg-muted p-1 data-[orientation=vertical]:flex-col', className)} />
}

export function TabsTrigger({ className, ...props }: ComponentProps<typeof TabsPrimitive.Trigger>) {
  return <TabsPrimitive.Trigger {...props} className={cn('min-h-11 min-w-11 rounded-lg border border-transparent px-3 text-label font-semibold text-muted-foreground transition-colors duration-standard enabled:cursor-pointer enabled:hover:text-foreground disabled:opacity-55 data-[state=active]:border-input data-[state=active]:bg-surface data-[state=active]:text-foreground', className)} />
}

export function TabsContent({ className, ...props }: ComponentProps<typeof TabsPrimitive.Content>) {
  return <TabsPrimitive.Content {...props} className={cn('mt-3 rounded-control', className)} />
}
