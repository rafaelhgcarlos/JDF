import type { ComponentProps } from 'react'
import { ChevronDown } from 'lucide-react'
import { cn } from '@/shared/lib/utils'
import { FieldFrame, fieldControlClass, useField } from './field'
import type { FieldProps } from './field'

export function Select({
  label, hint, error, success, id, required, className, children,
  'aria-describedby': describedBy, 'aria-invalid': invalid, ...props
}: Omit<ComponentProps<'select'>, 'multiple' | 'size'> & FieldProps) {
  const field = useField({ label, hint, error, success, id, required, 'aria-describedby': describedBy, 'aria-invalid': invalid })
  return (
    <FieldFrame field={field}>
      <div className="relative min-w-0">
        <select {...props} {...field.inputProps} className={cn(fieldControlClass, 'appearance-none pe-10 enabled:cursor-pointer', className)}>
          {children}
        </select>
        <ChevronDown aria-hidden="true" className="pointer-events-none absolute end-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
      </div>
    </FieldFrame>
  )
}
