import { cva } from 'class-variance-authority'

export const buttonVariants = cva(
  'inline-flex min-w-11 max-w-full items-center justify-center gap-2 rounded-control border border-transparent text-center text-label font-semibold transition-colors duration-(--duration-control) ease-(--ease-control) disabled:opacity-55 aria-disabled:opacity-55 [&_svg]:size-4 [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        primary: 'bg-primary text-primary-foreground hover:bg-primary-hover active:bg-primary-active',
        secondary: 'bg-secondary text-secondary-foreground hover:bg-secondary-hover active:bg-secondary-active',
        outline: 'border-input bg-surface text-foreground hover:bg-background active:bg-muted',
        ghost: 'text-foreground hover:bg-muted active:bg-border',
        destructive: 'bg-destructive text-destructive-foreground hover:bg-destructive-hover active:bg-destructive-hover',
        link: 'text-interactive underline decoration-1 underline-offset-4 hover:text-interactive-hover',
      },
      size: {
        sm: 'min-h-11 px-3',
        md: 'min-h-11 px-4',
        lg: 'min-h-12 px-5 text-body',
        icon: 'size-11 p-0',
      },
    },
    defaultVariants: { variant: 'primary', size: 'md' },
  },
)
