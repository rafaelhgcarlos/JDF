import { LoaderCircle } from 'lucide-react'
import { cn } from '@/shared/lib/utils'

export function Spinner({ className, label }: { className?: string; label?: string }) {
  return (
    <span className={cn('inline-flex shrink-0', className)} role={label ? 'status' : undefined} aria-hidden={label ? undefined : true}>
      <LoaderCircle aria-hidden="true" className="size-5 animate-spin motion-reduce:animate-none" />
      {label && <span className="sr-only">{label}</span>}
    </span>
  )
}
