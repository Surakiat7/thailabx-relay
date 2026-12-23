'use client'

import { UploadIcon } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useRef } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { routes } from '@/config/routes'
import { MAX_FACTORY_FILE_BYTES } from '@/domain/factory'
import { useCommand } from '@/state/workspace-provider'

export function ImportFactoryButton() {
  const command = useCommand()
  const router = useRouter()
  const input = useRef<HTMLInputElement>(null)
  const importFile = async (file: File) => {
    if (file.size > MAX_FACTORY_FILE_BYTES)
      return toast.error('This file is too large for a factory.')
    const result = command({ type: 'factory.import', text: await file.text() }, 'Factory imported')
    if (result.ok) router.push(routes.factory(result.value, 'settings'))
  }
  return (
    <>
      <input
        ref={input}
        type="file"
        hidden
        accept=".json,application/json"
        aria-label="Factory file"
        onChange={(e) => {
          const file = e.target.files?.[0]
          e.target.value = ''
          if (file) void importFile(file)
        }}
      />
      <Button variant="outline" onClick={() => input.current?.click()}>
        <UploadIcon /> Import
      </Button>
    </>
  )
}
