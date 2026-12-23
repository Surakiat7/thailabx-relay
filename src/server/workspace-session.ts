import 'server-only'
import { cache } from 'react'
import { z } from 'zod'
import { capabilities } from '@/config/env'
import { createStarterWorkspace } from '@/data/starter-workspace'
import type { WorkspaceState } from '@/domain/models'
import { restoreWorkspace, savedWorkspaceSchema } from '@/domain/workspace-document'
import { createSupabase } from './supabase'

export type Account = { name: string; email: string }
export type OpenWorkspace = {
  account: Account
  state: WorkspaceState
  /** 0 means nothing has been stored yet. */
  revision: number
  openedAt: number
}
export type WorkspaceSession =
  | { status: 'demo' | 'signed-out' | 'unavailable' }
  | { status: 'not-allowed'; account: Account }
  | { status: 'ready'; workspace: OpenWorkspace }

const loaded = z.object({ member: z.boolean(), workspace: savedWorkspaceSchema.nullable() })

/** Identity is confirmed by Supabase on every page load. Shared by the layouts of one request. */
export const getWorkspaceSession = cache(async (): Promise<WorkspaceSession> => {
  const supabase = await createSupabase()
  if (!supabase) return { status: 'demo' }

  const { data, error } = await supabase.auth.getUser()
  if (!data.user) {
    return { status: error && (error.status ?? 500) >= 500 ? 'unavailable' : 'signed-out' }
  }
  const email = data.user.email ?? ''
  const fullName: unknown = data.user.user_metadata['full_name']
  const account = { email, name: typeof fullName === 'string' && fullName ? fullName : email }

  const response = await supabase.rpc('load_workspace')
  const result = loaded.safeParse(response.data)
  if (response.error || !result.success) {
    // Never fall back to an empty workspace: it would look like lost work.
    console.error('Workspace could not be loaded', response.error?.code ?? 'unexpected shape')
    return { status: 'unavailable' }
  }
  if (!result.data.member) return { status: 'not-allowed', account }

  const openedAt = Date.now()
  const saved = result.data.workspace
  return {
    status: 'ready',
    workspace: {
      account,
      openedAt,
      revision: saved?.revision ?? 0,
      state: saved
        ? restoreWorkspace(saved, capabilities.emailMode)
        : createStarterWorkspace(openedAt, capabilities.emailMode),
    },
  }
})
