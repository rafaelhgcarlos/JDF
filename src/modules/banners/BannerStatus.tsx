import { Archive, CheckCircle2, Clock, FileText, TimerOff } from 'lucide-react'
import { Badge } from '@/shared/ui/badge'
import type { BannerState } from './banner-model'

const states = {
  published: { label: 'Publicado', icon: CheckCircle2, variant: 'success' },
  scheduled: { label: 'Agendado', icon: Clock, variant: 'warning' },
  expired: { label: 'Expirado', icon: TimerOff, variant: 'destructive' },
  draft: { label: 'Rascunho', icon: FileText, variant: 'neutral' },
  archived: { label: 'Arquivado', icon: Archive, variant: 'outline' },
} as const

export function BannerStatus({ state }: { state: BannerState }) {
  const { label, icon: Icon, variant } = states[state]
  return <Badge variant={variant}><Icon aria-hidden="true" /> {label}</Badge>
}
