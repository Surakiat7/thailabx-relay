'use client'

import { SearchIcon } from 'lucide-react'
import { useId, type ComponentProps, type ReactNode } from 'react'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { NativeSelect } from '@/components/ui/native-select'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'

type FieldProps = { label: string; hint?: string; hideLabel?: boolean; className?: string }

function Field({
  label,
  hint,
  hideLabel,
  className,
  id,
  children,
}: FieldProps & { id: string; children: ReactNode }) {
  return (
    <div className={cn('grid min-w-0 content-start gap-1.5', className)}>
      <Label htmlFor={id} className={hideLabel ? 'sr-only' : undefined}>
        {label}
      </Label>
      {children}
      {hint && (
        <p id={`${id}-hint`} className="text-xs text-muted-foreground">
          {hint}
        </p>
      )}
    </div>
  )
}

export function TextField({
  label,
  hint,
  hideLabel,
  className,
  ...props
}: FieldProps & Omit<ComponentProps<'input'>, 'id'>) {
  const id = useId()
  return (
    <Field {...{ label, hint, hideLabel, className, id }}>
      <Input id={id} aria-describedby={hint ? `${id}-hint` : undefined} {...props} />
    </Field>
  )
}

export function TextAreaField({
  label,
  hint,
  hideLabel,
  className,
  mono,
  ...props
}: FieldProps & { mono?: boolean } & Omit<ComponentProps<'textarea'>, 'id'>) {
  const id = useId()
  return (
    <Field {...{ label, hint, hideLabel, className, id }}>
      <Textarea
        id={id}
        aria-describedby={hint ? `${id}-hint` : undefined}
        className={mono ? 'font-mono text-[13px]' : undefined}
        {...props}
      />
    </Field>
  )
}

export function SelectField({
  label,
  hint,
  hideLabel,
  className,
  children,
  ...props
}: FieldProps & Omit<ComponentProps<'select'>, 'id' | 'size'>) {
  const id = useId()
  return (
    <Field
      {...{ label, hint, hideLabel, id }}
      className={cn('[&>[data-slot=native-select-wrapper]]:w-full', className)}
    >
      <NativeSelect
        id={id}
        aria-describedby={hint ? `${id}-hint` : undefined}
        className="bg-background"
        {...props}
      >
        {children}
      </NativeSelect>
    </Field>
  )
}

export function CheckField({
  label,
  description,
  checked,
  onChange,
  disabled,
}: {
  label: ReactNode
  description?: ReactNode
  checked: boolean
  onChange: (checked: boolean) => void
  disabled?: boolean
}) {
  const id = useId()
  return (
    <div className="flex min-w-0 items-start gap-2.5 py-1.5">
      <Checkbox
        id={id}
        checked={checked}
        disabled={disabled}
        onCheckedChange={(v) => onChange(v === true)}
        className="mt-0.5 border-[#8791a5]"
      />
      <label htmlFor={id} className="min-w-0 wrap-anywhere">
        <span>{label}</span>
        {description && <span className="block text-xs text-muted-foreground">{description}</span>}
      </label>
    </div>
  )
}

export function SearchField({
  label,
  className,
  ...props
}: { label: string } & Omit<ComponentProps<'input'>, 'id' | 'type'>) {
  return (
    <div className={cn('relative min-w-0 flex-1 basis-56', className)}>
      <SearchIcon aria-hidden className="absolute top-2.5 left-3 size-4 text-muted-foreground" />
      <Input
        type="search"
        aria-label={label}
        placeholder={label}
        className="bg-background pl-9"
        {...props}
      />
    </div>
  )
}
