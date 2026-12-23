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
import type { Capabilities } from '@/config/env-schema'
import type { WorkspaceState } from '@/domain/models'
import type { Result } from '@/domain/result'
import { sendWorkspace } from '@/lib/send-workspace'
import type { WorkspaceCommand } from './workspace-reducer'
import { WorkspaceStore } from './workspace-store'
import { WorkspaceSync, type SyncStatus } from './workspace-sync'

type Account = { name: string; email: string }
type Opened = { account: Account; state: WorkspaceState; revision: number; openedAt: number }
type ContextValue = {
  store: WorkspaceStore
  sync: WorkspaceSync | null
  account: Account | null
  capabilities: Capabilities
}
const WorkspaceContext = createContext<ContextValue | null>(null)

const TICK_MS = 700
const REFRESH_MS = 15_000

function createContextValue(capabilities: Capabilities, opened: Opened | null): ContextValue {
  const store = new WorkspaceStore(
    capabilities.emailMode,
    opened && { state: opened.state, now: opened.openedAt },
  )
  const sync =
    opened &&
    new WorkspaceSync(
      () => store.getSnapshot().state,
      opened.revision > 0 ? opened.state : null,
      opened.revision,
      sendWorkspace,
    )
  return { store, sync, account: opened?.account ?? null, capabilities }
}

export function WorkspaceProvider({
  capabilities,
  opened,
  children,
}: {
  capabilities: Capabilities
  opened: Opened | null
  children: ReactNode
}) {
  const [value] = useState(() => createContextValue(capabilities, opened))
  const { store, sync } = value
  useEffect(() => {
    store.start(() => Date.now())
    const tick = setInterval(store.tick, TICK_MS)
    const refresh = setInterval(store.refreshTime, REFRESH_MS)
    return () => {
      clearInterval(tick)
      clearInterval(refresh)
    }
  }, [store])
  useEffect(() => {
    if (!sync) return
    const unsubscribe = store.subscribe(sync.notice)
    sync.notice()
    const leave = () => void sync.flush(true)
    const hide = () => {
      if (document.visibilityState === 'hidden') leave()
    }
    const warn = (event: BeforeUnloadEvent) => {
      if (sync.dirty) event.preventDefault()
    }
    const online = () => void sync.flush()
    window.addEventListener('pagehide', leave)
    window.addEventListener('beforeunload', warn)
    window.addEventListener('online', online)
    document.addEventListener('visibilitychange', hide)
    return () => {
      unsubscribe()
      sync.stop()
      window.removeEventListener('pagehide', leave)
      window.removeEventListener('beforeunload', warn)
      window.removeEventListener('online', online)
      document.removeEventListener('visibilitychange', hide)
    }
  }, [store, sync])
  return <WorkspaceContext value={value}>{children}</WorkspaceContext>
}

function useWorkspaceContext() {
  const context = useContext(WorkspaceContext)
  if (!context) throw new Error('useWorkspace needs a WorkspaceProvider')
  return context
}

export function useWorkspace() {
  const { store, account, capabilities } = useWorkspaceContext()
  const { state, now } = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot)
  return {
    state,
    now,
    account,
    capabilities,
    isDemo: capabilities.mode === 'demo',
    run: store.run,
    reset: store.reset,
    skipAhead: store.skipAhead,
  }
}

const never = () => () => {}
const nothing = () => null

/** Null in the demo, where nothing is saved. */
export function useSaveStatus(): { status: SyncStatus; retry: () => void } | null {
  const { sync } = useWorkspaceContext()
  const status = useSyncExternalStore(
    sync?.subscribe ?? never,
    sync?.getStatus ?? nothing,
    sync?.getStatus ?? nothing,
  )
  return sync && status ? { status, retry: () => void sync.flush() } : null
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
