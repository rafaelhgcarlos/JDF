import type { ComponentProps } from 'react'
import { Dialog as DialogPrimitive } from 'radix-ui'
import { cn } from '@/shared/lib/utils'
import { DialogClose, DialogCloseButton, DialogDescription, DialogFooter, DialogTitle, DialogTrigger } from './dialog'
import { modalClass, overlayClass } from './modal-styles'

export const Sheet = DialogPrimitive.Root
export const SheetTrigger = DialogTrigger
export const SheetTitle = DialogTitle
export const SheetDescription = DialogDescription
export const SheetClose = DialogClose
export const SheetFooter = DialogFooter

const sides = {
  right: 'inset-y-0 end-0 w-full sm:max-w-md',
  bottom: 'inset-x-0 bottom-0 max-h-[min(85dvh,calc(100dvh-env(safe-area-inset-top)-1rem))] rounded-t-panel',
}

export function SheetContent({ side = 'right', className, children, ...props }: ComponentProps<typeof DialogPrimitive.Content> & { side?: keyof typeof sides }) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className={overlayClass} />
      <DialogPrimitive.Content
        {...props}
        className={cn(modalClass, sides[side], 'pt-[max(1.25rem,env(safe-area-inset-top))] pb-[max(1.25rem,env(safe-area-inset-bottom))] [padding-inline-end:max(1.25rem,env(safe-area-inset-right))]', className)}
      >
        {children}
        <DialogCloseButton />
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  )
}
