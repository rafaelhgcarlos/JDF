import { ShareLink } from '@/shared/ui/share-link'

export function ServiceShare({ name, url }: { name: string; url: string }) {
  return <ShareLink name={name} url={url} subject="serviço" />
}
