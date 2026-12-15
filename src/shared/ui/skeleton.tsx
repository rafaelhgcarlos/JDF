import type { ComponentProps } from 'react'
import { cn } from '@/shared/lib/utils'

export function Skeleton({ className, ...props }: ComponentProps<'div'>) {
  return <div {...props} aria-hidden="true" className={cn('animate-pulse rounded-control bg-skeleton theme-colors motion-reduce:animate-none', className)} />
}
