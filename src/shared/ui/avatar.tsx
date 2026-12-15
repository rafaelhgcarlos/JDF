import { cva } from 'class-variance-authority'
import type { VariantProps } from 'class-variance-authority'
import { Avatar as AvatarPrimitive } from 'radix-ui'
import { cn } from '@/shared/lib/utils'

const avatarVariants = cva('relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-muted text-foreground', {
  variants: { size: { sm: 'size-8 text-caption', md: 'size-10 text-label', lg: 'size-14 text-h4' } },
  defaultVariants: { size: 'md' },
})

type AvatarProps = VariantProps<typeof avatarVariants> & {
  src?: string
  initials: string
  label?: string
  className?: string
}

export function Avatar({ src, label, initials, size, className }: AvatarProps) {
  return (
    <AvatarPrimitive.Root className={cn(avatarVariants({ size }), className)} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      {src && <AvatarPrimitive.Image src={src} alt="" className="size-full object-cover" />}
      <AvatarPrimitive.Fallback className="font-semibold">{initials}</AvatarPrimitive.Fallback>
    </AvatarPrimitive.Root>
  )
}
