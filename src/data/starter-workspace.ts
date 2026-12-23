import type { WorkspaceState } from '@/domain/models'
import { demoRepository } from './demo/demo-repository'

/** A new real workspace: the built-in factories and catalogs, and no invented activity. */
export function createStarterWorkspace(at: number, emailMode: 'preview' | 'off'): WorkspaceState {
  const seed = demoRepository.loadWorkspace({ at, emailMode })
  return {
    ...seed,
    workspace: { ...seed.workspace, demo: false, activeProfileByProvider: {} },
    profiles: [],
    items: [],
    runs: [],
    approvals: [],
    outputs: [],
    traces: [],
    notifications: [],
  }
}
