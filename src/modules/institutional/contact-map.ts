import { safeHttps } from '@/modules/company-settings/settings-links'

// Use explicit pin coordinates only. A map viewport or shortened URL does not establish the store's location.
function mapCoordinates(href: string | undefined) {
  const safe = safeHttps(href)
  if (!safe) return null
  const url = new URL(safe)
  let marker: string | null = null
  if (['www.openstreetmap.org', 'openstreetmap.org'].includes(url.hostname)) {
    const lat = url.searchParams.get('mlat')
    const lon = url.searchParams.get('mlon')
    marker = lat && lon ? `${lat},${lon}` : url.searchParams.get('marker')
  } else if (['www.google.com', 'google.com', 'maps.google.com', 'www.google.com.br', 'maps.google.com.br'].includes(url.hostname)
    && (url.pathname.startsWith('/maps') || url.hostname.startsWith('maps.google.'))) {
    marker = url.searchParams.get('query') ?? url.searchParams.get('q')
    if (!marker && url.pathname.startsWith('/maps/place/')) {
      const pins = [...url.pathname.matchAll(/!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)(?=!|$)/g)]
      if (pins.length === 1) marker = `${pins[0]![1]},${pins[0]![2]}`
    }
  }
  if (!marker || !/^\s*-?\d+(?:\.\d+)?\s*,\s*-?\d+(?:\.\d+)?\s*$/.test(marker)) return null
  const [lat, lon] = marker.split(',').map(Number) as [number, number]
  return Math.abs(lat) <= 85 && Math.abs(lon) <= 180 ? { lat, lon } : null
}

export function contactMap(address?: string, mapHref?: string) {
  const external = safeHttps(mapHref)
  const point = mapCoordinates(external)
  const destination = point ? `${point.lat},${point.lon}` : address?.trim().replace(/\s*\n\s*/g, ', ')
  const routeHref = destination ? `https://www.google.com/maps/dir/?${new URLSearchParams({ api: '1', destination })}` : undefined
  let embedHref: string | undefined
  if (point) {
    const { lat, lon } = point
    const bbox = [Math.max(-180, lon - .006), Math.max(-85, lat - .004), Math.min(180, lon + .006), Math.min(85, lat + .004)]
    embedHref = `https://www.openstreetmap.org/export/embed.html?${new URLSearchParams({ bbox: bbox.join(','), layer: 'mapnik', marker: `${lat},${lon}` })}`
  }
  return { external, routeHref, embedHref }
}
