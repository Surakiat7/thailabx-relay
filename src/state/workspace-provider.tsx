'use client'

import {
  createContext,
  useContext,
  useEffect,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react'
import { toast } from 'sonner'
import type { DemoCapabilities } from '@/config/env-schema'
import type { Result } from '@/domain/result'
import type { WorkspaceCommand } from './workspace-reducer'
import { WorkspaceStore } from './workspace-store'

type ContextValue = { store: WorkspaceStore; capabilities: DemoCapabilities }
const WorkspaceContext = createContext<ContextValue | null>(null)

const TICK_MS = 700
const REFRESH_MS = 15_000

export function WorkspaceProvider({
  capabilities,
  children,
}: {
  capabilities: DemoCapabilities
  children: ReactNode
}) {
  const [store] = useState(() => new WorkspaceStore(capabilities.emailMode))
  useEffect(() => {
    store.start(() => Date.now())
    const tick = setInterval(store.tick, TICK_MS)
    const refresh = setInterval(store.refreshTime, REFRESH_MS)
    return () => {
      clearInterval(tick)
      clearInterval(refresh)
    }
  }, [store])
  return <WorkspaceContext value={{ store, capabilities }}>{children}</WorkspaceContext>
}

export function useWorkspace() {
  const context = useContext(WorkspaceContext)
  if (!context) throw new Error('useWorkspace needs a WorkspaceProvider')
  const { store, capabilities } = context
  const { state, now } = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot)
  return {
    state,
    now,
    capabilities,
    run: store.run,
    reset: store.reset,
    skipAhead: store.skipAhead,
  }
}

/** Runs a command and reports the outcome where the person is already looking. */
export function useCommand() {
  const { run } = useWorkspace()
  return (command: WorkspaceCommand, success?: string): Result<string> => {
    const result = run(command)
    if (!result.ok) toast.error(result.error)
    else if (success) toast.success(success)
    return result
  }
}
