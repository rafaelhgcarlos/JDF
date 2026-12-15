import type { ReactNode } from 'react'
import { CircleAlert, PackageOpen } from 'lucide-react'
import { cn } from '@/shared/lib/utils'
import { Spinner } from './spinner'

type StateProps = { title: string; description?: string; action?: ReactNode; className?: string }

function Feedback({ title, description, action, className, icon, role }: StateProps & { icon: ReactNode; role?: 'alert' | 'status' }) {
  return (
    <div className={cn('flex min-w-0 flex-col items-center gap-3 rounded-panel border border-border bg-surface p-5 text-center theme-colors', className)}>
      <span aria-hidden="true" className={cn('grid size-10 shrink-0 place-items-center rounded-control', role === 'alert' ? 'bg-destructive-surface text-destructive-text' : 'bg-muted text-interactive')}>
        {icon}
      </span>
      <div role={role}>
        <p className="text-h5 font-semibold">{title}</p>
        {description && <p className="mt-1 text-body-sm text-muted-foreground">{description}</p>}
      </div>
      {action && <div className="mt-1">{action}</div>}
    </div>
  )
}

export function EmptyState(props: StateProps) {
  return <Feedback {...props} icon={<PackageOpen className="size-5" />} />
}

export function ErrorState(props: StateProps) {
  return <Feedback {...props} role="alert" icon={<CircleAlert className="size-5" />} />
}

export function LoadingState(props: Omit<StateProps, 'action'>) {
  return <Feedback {...props} role="status" icon={<Spinner />} />
}
