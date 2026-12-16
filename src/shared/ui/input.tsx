import type { ComponentProps, ReactNode } from 'react'
import { cn } from '@/shared/lib/utils'
import { FieldFrame, fieldControlClass, useField } from './field'
import type { FieldProps } from './field'

export function Input({
  label, hint, error, success, id, required, className, leading, trailing,
  'aria-describedby': describedBy, 'aria-invalid': invalid, ...props
}: ComponentProps<'input'> & FieldProps & { leading?: ReactNode; trailing?: ReactNode }) {
  const field = useField({ label, hint, error, success, id, required, 'aria-describedby': describedBy, 'aria-invalid': invalid })
  const input = <input {...props} {...field.inputProps} className={cn(fieldControlClass, leading && 'ps-11', trailing && 'pe-14', className)} />
  return (
    <FieldFrame field={field}>
      {leading || trailing ? (
        <div className="group/input-frame relative">
          {leading && <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 start-4 flex items-center text-muted-foreground transition-colors duration-standard group-focus-within/input-frame:text-interactive">{leading}</span>}
          {input}
          {trailing && <span className="absolute inset-y-0 end-1 flex items-center">{trailing}</span>}
        </div>
      ) : input}
    </FieldFrame>
  )
}
