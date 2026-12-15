import type { ComponentProps } from 'react'
import { cva } from 'class-variance-authority'
import type { VariantProps } from 'class-variance-authority'
import { cn } from '@/shared/lib/utils'

const badgeVariants = cva('inline-flex w-fit max-w-full items-center gap-1.5 rounded-full px-2.5 py-1 text-caption font-semibold [&_svg]:size-3.5 [&_svg]:shrink-0', {
  variants: {
    variant: {
      neutral: 'bg-muted text-foreground',
      primary: 'bg-primary text-primary-foreground',
      outline: 'border border-input bg-surface text-foreground',
      success: 'bg-success-surface text-success',
      warning: 'bg-warning-surface text-warning',
      destructive: 'bg-destructive-surface text-destructive-text',
    },
  },
  defaultVariants: { variant: 'neutral' },
})

export function Badge({ className, variant, ...props }: ComponentProps<'span'> & VariantProps<typeof badgeVariants>) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />
}
