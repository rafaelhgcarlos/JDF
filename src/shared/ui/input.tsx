import type { ComponentProps } from 'react'
import { cn } from '@/shared/lib/utils'
import { FieldFrame, fieldControlClass, useField } from './field'
import type { FieldProps } from './field'

export function Input({
  label, hint, error, success, id, required, className,
  'aria-describedby': describedBy, 'aria-invalid': invalid, ...props
}: ComponentProps<'input'> & FieldProps) {
  const field = useField({ label, hint, error, success, id, required, 'aria-describedby': describedBy, 'aria-invalid': invalid })
  return (
    <FieldFrame field={field}>
      <input {...props} {...field.inputProps} className={cn(fieldControlClass, className)} />
    </FieldFrame>
  )
}
