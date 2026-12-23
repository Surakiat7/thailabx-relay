import type { FactoryTemplate } from './factory'
import type { WorkspaceState } from './models'

/**
 * Supplies the starting snapshot. The reducer owns every change after that, so an
 * implementation must not keep a second mutable copy. A future Supabase version
 * loads the same shape and persists the state a command produced.
 */
export interface WorkspaceRepository {
  loadWorkspace(options: { at: number; emailMode: 'preview' | 'off' }): WorkspaceState
}

export interface FactoryRepository {
  listTemplates(): FactoryTemplate[]
}
