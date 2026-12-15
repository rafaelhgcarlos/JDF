import type { ComponentProps } from 'react'
import { cn } from '@/shared/lib/utils'

export function Skeleton({ className, ...props }: ComponentProps<'div'>) {
  return <div {...props} aria-hidden="true" className={cn('animate-pulse rounded-control bg-muted motion-reduce:animate-none', className)} />
}
