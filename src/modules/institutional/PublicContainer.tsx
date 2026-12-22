import type { ComponentProps } from 'react'
import { Container } from '@/shared/ui/layout'
import { cn } from '@/shared/lib/utils'

export function PublicContainer({ className, ...props }: ComponentProps<typeof Container>) {
  return <Container {...props} className={cn('public-container', className)} />
}
