import type { ComponentProps } from 'react'
import { AlertDialog as AlertDialogPrimitive } from 'radix-ui'
import { cn } from '@/shared/lib/utils'
import { Button } from './button'
import { DialogFooter } from './dialog'
import { centeredModalClass, modalClass, overlayClass } from './modal-styles'

export const AlertDialog = AlertDialogPrimitive.Root
export const AlertDialogTrigger = AlertDialogPrimitive.Trigger
export const AlertDialogFooter = DialogFooter

export function AlertDialogTitle({ className, ...props }: ComponentProps<typeof AlertDialogPrimitive.Title>) {
  return <AlertDialogPrimitive.Title {...props} className={cn('text-h3', className)} />
}

export function AlertDialogDescription({ className, ...props }: ComponentProps<typeof AlertDialogPrimitive.Description>) {
  return <AlertDialogPrimitive.Description {...props} className={cn('mt-2 text-body-sm text-muted-foreground', className)} />
}

export function AlertDialogCancel(props: Omit<ComponentProps<typeof Button>, 'type'>) {
  return <AlertDialogPrimitive.Cancel asChild><Button variant="outline" {...props} /></AlertDialogPrimitive.Cancel>
}

export function AlertDialogAction(props: Omit<ComponentProps<typeof Button>, 'type'>) {
  return <AlertDialogPrimitive.Action asChild><Button variant="destructive" {...props} /></AlertDialogPrimitive.Action>
}

export function AlertDialogContent({ className, ...props }: ComponentProps<typeof AlertDialogPrimitive.Content>) {
  return (
    <AlertDialogPrimitive.Portal>
      <AlertDialogPrimitive.Overlay className={overlayClass} />
      <AlertDialogPrimitive.Content {...props} className={cn(modalClass, centeredModalClass, className)} />
    </AlertDialogPrimitive.Portal>
  )
}
