import type { ComponentProps } from 'react'
import { ChevronDown } from 'lucide-react'
import { Accordion as AccordionPrimitive } from 'radix-ui'
import { cn } from '@/shared/lib/utils'

export const Accordion = AccordionPrimitive.Root

export function AccordionItem({ className, ...props }: ComponentProps<typeof AccordionPrimitive.Item>) {
  return <AccordionPrimitive.Item {...props} className={cn('border-b border-border last:border-b-0', className)} />
}

export function AccordionTrigger({ className, children, ...props }: ComponentProps<typeof AccordionPrimitive.Trigger>) {
  return (
    <AccordionPrimitive.Header className="font-sans">
      <AccordionPrimitive.Trigger {...props} className={cn('group flex min-h-11 w-full items-center justify-between gap-3 rounded-md py-2 text-start text-label font-semibold enabled:cursor-pointer enabled:hover:text-interactive-hover disabled:opacity-55', className)}>
        {children}
        <ChevronDown aria-hidden="true" className="size-4 shrink-0 transition-transform duration-standard group-data-[state=open]:rotate-180" />
      </AccordionPrimitive.Trigger>
    </AccordionPrimitive.Header>
  )
}

export function AccordionContent({ className, ...props }: ComponentProps<typeof AccordionPrimitive.Content>) {
  return <AccordionPrimitive.Content {...props} className={cn('pb-3 text-body-sm text-muted-foreground', className)} />
}
