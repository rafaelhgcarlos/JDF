import type { ComponentProps } from 'react'
import type { VariantProps } from 'class-variance-authority'
import { cn } from '@/shared/lib/utils'
import { buttonVariants } from './button-variants'
import { Spinner } from './spinner'

type ButtonProps = ComponentProps<'button'> & VariantProps<typeof buttonVariants> & { loading?: boolean }

export function Button({ className, variant, size, type = 'button', loading = false, disabled, children, ...props }: ButtonProps) {
  return (
    <button
      {...props}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || props['aria-busy']}
      className={cn(buttonVariants({ variant, size }), 'enabled:active:translate-y-px motion-reduce:enabled:active:translate-y-0', className)}
    >
      {loading && <Spinner />}
      {children}
    </button>
  )
}

type IconButtonProps = Omit<ButtonProps, 'size' | 'aria-label' | 'aria-labelledby'> & { label: string }

export function IconButton({ label, variant = 'ghost', children, loading, ...props }: IconButtonProps) {
  return <Button {...props} aria-label={label} size="icon" variant={variant} loading={loading}>{loading ? null : children}</Button>
}
