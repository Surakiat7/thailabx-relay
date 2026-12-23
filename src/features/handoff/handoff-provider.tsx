'use client'

import { createContext, useContext, useState, type ReactNode } from 'react'
import { HandoffDialog } from './handoff-dialog'

export type HandoffStart = { itemId?: string; profileId?: string }
const HandoffContext = createContext<((start?: HandoffStart) => void) | null>(null)

/** One dialog for the whole workspace, opened from anywhere. */
export function HandoffProvider({ children }: { children: ReactNode }) {
  const [request, setRequest] = useState<{ start: HandoffStart; submissionId: string } | null>(null)
  return (
    <HandoffContext
      value={(start = {}) => setRequest({ start, submissionId: crypto.randomUUID() })}
    >
      {children}
      {request && (
        <HandoffDialog key={request.submissionId} {...request} onClose={() => setRequest(null)} />
      )}
    </HandoffContext>
  )
}

export function useHandoff() {
  const open = useContext(HandoffContext)
  if (!open) throw new Error('useHandoff needs a HandoffProvider')
  return open
}
