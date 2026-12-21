import { useEffect, useState } from 'react'
import type { Banner } from './banner-model'

export function useBannerClock(banners: Banner[]) {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const boundaries = banners.flatMap(({ startsAt, endsAt }) => [startsAt?.toMillis(), endsAt?.toMillis()])
      .filter((time): time is number => time !== undefined && time > now)
    const update = () => setNow(Date.now())
    const delay = Math.max(1, Math.min(60_000, ...boundaries.map((time) => time - Date.now())))
    const timer = window.setTimeout(update, delay)
    window.addEventListener('focus', update)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('focus', update)
    }
  }, [banners, now])
  return now
}
