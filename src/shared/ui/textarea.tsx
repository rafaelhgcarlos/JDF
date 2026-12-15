import type { ComponentProps } from 'react'
import { cn } from '@/shared/lib/utils'
import { FieldFrame, fieldControlClass, useField } from './field'
import type { FieldProps } from './field'

export function Textarea({
  label, hint, error, success, id, required, className, rows = 3,
  'aria-describedby': describedBy, 'aria-invalid': invalid, ...props
}: ComponentProps<'textarea'> & FieldProps) {
  const field = useField({ label, hint, error, success, id, required, 'aria-describedby': describedBy, 'aria-invalid': invalid })
  return (
    <FieldFrame field={field}>
      <textarea {...props} {...field.inputProps} rows={rows} className={cn(fieldControlClass, 'resize-y', className)} />
    </FieldFrame>
  )
}
