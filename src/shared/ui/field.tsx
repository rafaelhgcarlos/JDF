import { useId } from 'react'
import type { ComponentProps, ReactNode } from 'react'
import { CheckCircle2, CircleAlert } from 'lucide-react'
import { Label as LabelPrimitive } from 'radix-ui'
import { cn } from '@/shared/lib/utils'

export function Label({ className, ...props }: ComponentProps<typeof LabelPrimitive.Root>) {
  return <LabelPrimitive.Root className={cn('block text-label font-semibold', className)} {...props} />
}

export type FieldProps = { label?: ReactNode; hint?: string; error?: string; success?: string }

type FieldAttributes = FieldProps & Pick<ComponentProps<'input'>, 'id' | 'aria-describedby' | 'aria-invalid' | 'required'>

export function useField({
  id, label, hint, error, success, required,
  'aria-describedby': describedBy, 'aria-invalid': invalid,
}: FieldAttributes) {
  const generatedId = useId()
  const controlId = id ?? generatedId
  const hintId = hint ? `${controlId}-hint` : undefined
  const status = error ? 'error' : success ? 'success' : undefined
  const message = error || success
  const messageId = message ? `${controlId}-message` : undefined

  return {
    inputProps: {
      id: controlId,
      required,
      'aria-describedby': [describedBy, hintId, messageId].filter(Boolean).join(' ') || undefined,
      'aria-invalid': error ? true : invalid,
      'data-status': status,
    },
    label,
    hint,
    hintId,
    message,
    messageId,
    status,
  }
}

export function FieldFrame({ field, children }: { field: ReturnType<typeof useField>; children: ReactNode }) {
  return (
    <div className="grid min-w-0 gap-2">
      {field.label && <Label htmlFor={field.inputProps.id}>{field.label}</Label>}
      {children}
      {field.hint && <p id={field.hintId} className="text-body-sm text-muted-foreground">{field.hint}</p>}
      {field.message && (
        <p
          id={field.messageId}
          role={field.status === 'error' ? 'alert' : 'status'}
          className={cn('flex items-start gap-2 text-body-sm', field.status === 'error' ? 'text-destructive-text' : 'text-success')}
        >
          {field.status === 'error'
            ? <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
            : <CheckCircle2 aria-hidden="true" className="mt-0.5 size-4 shrink-0" />}
          {field.message}
        </p>
      )}
    </div>
  )
}

export const fieldControlClass = 'block min-h-11 w-full min-w-0 rounded-control border border-input bg-input-surface px-3 py-2 text-body text-foreground transition-colors duration-standard placeholder:text-muted-foreground enabled:hover:border-interactive-border disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-foreground aria-invalid:border-destructive-text data-[status=success]:border-success'
