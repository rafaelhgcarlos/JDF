import { Archive, CheckCircle2, EyeOff, FileText } from 'lucide-react'
import { Badge } from '@/shared/ui/badge'
import type { PortfolioStatus as Status } from './portfolio-model'

const states = {
  PUBLISHED: { label: 'Publicado', variant: 'success', icon: CheckCircle2 },
  DRAFT: { label: 'Rascunho', variant: 'neutral', icon: FileText },
  ARCHIVED: { label: 'Arquivado', variant: 'outline', icon: Archive },
  HIDDEN: { label: 'Oculto', variant: 'warning', icon: EyeOff },
} as const

export function PortfolioStatus({ status }: { status: Status }) {
  const { label, variant, icon: Icon } = states[status]
  return <Badge variant={variant}><Icon aria-hidden="true" /> {label}</Badge>
}
