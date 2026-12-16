import { useContext } from 'react'
import type { ImgHTMLAttributes } from 'react'
import { cn } from '@/shared/lib/utils'
import { ThemeContext } from '@/shared/theme/theme-context'
import lightning from '@/assets/brand/jdf-lightning.webp'
import blackLogo from '@/assets/brand/logo-jdf-black.webp'
import blueLogo from '@/assets/brand/logo-jdf-blue.webp'
import orangeLogo from '@/assets/brand/logo-jdf-orange.webp'
import whiteLogo from '@/assets/brand/logo-jdf-white.webp'

export type BrandLogoVariant = 'institutional' | 'orange' | 'blue' | 'white' | 'black' | 'lightning' | 'auto'
export type BrandSurface = 'light' | 'dark' | 'theme' | 'institutional' | 'compact'
export type BrandLogoSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'hero' | 'responsive'

const logoAssets = {
  orange: { src: orangeLogo, width: 1920, height: 772, alt: 'JDF Materiais e Serviços Elétricos' },
  blue: { src: blueLogo, width: 1920, height: 772, alt: 'JDF Materiais e Serviços Elétricos' },
  white: { src: whiteLogo, width: 1920, height: 772, alt: 'JDF Materiais e Serviços Elétricos' },
  black: { src: blackLogo, width: 1920, height: 772, alt: 'JDF Materiais e Serviços Elétricos' },
  lightning: { src: lightning, width: 1080, height: 1080, alt: 'Símbolo da JDF' },
} as const

const sizeClasses: Record<BrandLogoSize, string> = {
  xs: 'w-8',
  sm: 'w-24',
  md: 'w-36',
  lg: 'w-48',
  xl: 'w-60',
  hero: 'w-[min(100%,28rem)]',
  responsive: 'w-32 sm:w-40 lg:w-48',
}

function resolveVariant(variant: BrandLogoVariant, surface: BrandSurface): keyof typeof logoAssets {
  if (variant !== 'auto' && variant !== 'institutional') return variant
  if (surface === 'compact') return 'lightning'
  if (surface === 'light') return 'black'
  if (surface === 'dark') return 'orange'
  return 'orange'
}

type BrandLogoProps = Omit<ImgHTMLAttributes<HTMLImageElement>, 'src' | 'alt' | 'width' | 'height' | 'style'> & {
  variant?: BrandLogoVariant
  surface?: BrandSurface
  size?: BrandLogoSize
  decorative?: boolean
}

/** Logo oficial da JDF. A variante automática depende da superfície informada, não do tema global. */
export function BrandLogo({ variant = 'auto', surface = 'light', size = 'md', decorative = false, className, ...props }: BrandLogoProps) {
  const theme = useContext(ThemeContext)
  const themeSurface = theme?.resolvedTheme ?? (typeof document !== 'undefined' && document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light')
  const resolvedSurface = surface === 'theme' ? themeSurface : surface
  const asset = logoAssets[resolveVariant(variant, resolvedSurface)]

  return (
    <img
      {...props}
      src={asset.src}
      alt={decorative ? '' : asset.alt}
      width={asset.width}
      height={asset.height}
      aria-hidden={decorative || undefined}
      className={cn('block max-w-full', sizeClasses[size], className, 'h-auto max-w-full object-contain')}
    />
  )
}
