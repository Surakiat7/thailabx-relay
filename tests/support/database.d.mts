import type { PGlite } from '@electric-sql/pglite'
import type { WorkspaceSave } from '../../src/domain/workspace-document'

export type TestUser = { id: string; email: string }
export const OWNER: TestUser
export const FRIEND: TestUser
export const STRANGER: TestUser
export function createDatabase(): Promise<{
  db: PGlite
  as(user: TestUser | null, sql: string, params?: unknown[]): Promise<Record<string, unknown>[]>
  load(user: TestUser | null): Promise<{ member: boolean; workspace: unknown }>
  save(user: TestUser | null, save: WorkspaceSave): Promise<number>
}>
