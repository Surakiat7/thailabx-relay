'use client'

import { CopyIcon } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { TextAreaField } from './fields'

/** Copies on click only. If the browser refuses, the text appears ready to select. */
export function CopyButton({ text, label = 'Copy' }: { text: string; label?: string }) {
  const [fallback, setFallback] = useState(false)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text)
      setFallback(false)
      toast.success('Copied')
    } catch {
      setFallback(true)
    }
  }
  return (
    <>
      <Button type="button" variant="outline" onClick={copy}>
        <CopyIcon /> {label}
      </Button>
      {fallback && (
        <TextAreaField
          className="w-full basis-full"
          label="Copy this text"
          hint="Your browser blocked copying. Press Ctrl+C or Command+C."
          readOnly
          autoFocus
          value={text}
          rows={4}
          onFocus={(e) => e.currentTarget.select()}
        />
      )}
    </>
  )
}
