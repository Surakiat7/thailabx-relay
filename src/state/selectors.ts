import { providerName, providers } from '@/config/providers'
import { recommend } from '@/domain/advisor'
import type { AccountProfile, WorkspaceItem, WorkspaceState } from '@/domain/models'

export const selectRecommendations = (state: WorkspaceState) => recommend(state, providerName)

export const selectUnread = (state: WorkspaceState) =>
  state.notifications.filter((n) => n.readAt === null)

/** Follows the fixed provider catalog, so switching accounts cannot reorder cards. */
export function selectProviderCards(state: WorkspaceState) {
  const known = new Set(providers.map((p) => p.id))
  const custom = [...new Set(state.profiles.map((p) => p.providerId))].filter(
    (id) => !known.has(id),
  )
  return [...providers.map((p) => p.id), ...custom].flatMap((providerId) => {
    const profiles = state.profiles.filter((p) => p.providerId === providerId)
    const active = profiles.find(
      (p) => p.id === state.workspace.activeProfileByProvider[providerId],
    )
    return profiles.length > 0 ? [{ providerId, profiles, active: active ?? null }] : []
  })
}

export const isActiveProfile = (state: WorkspaceState, profile: AccountProfile) =>
  state.workspace.activeProfileByProvider[profile.providerId] === profile.id

export const selectItems = (state: WorkspaceState, kind: WorkspaceItem['kind']) =>
  state.items
    .filter((i) => i.kind === kind)
    .sort((a, b) => b.updatedAt - a.updatedAt || a.id.localeCompare(b.id, 'en', { numeric: true }))

export const selectFactories = (state: WorkspaceState, archived = false) =>
  state.factories.filter((f) => f.archived === archived)

export const selectTraces = (state: WorkspaceState) =>
  [...state.traces].sort((a, b) => b.startedAt - a.startedAt || a.id.localeCompare(b.id))

export const selectRuns = (state: WorkspaceState, factoryId?: string) =>
  state.runs
    .filter((r) => !factoryId || r.factoryId === factoryId)
    .sort((a, b) => b.startedAt - a.startedAt || b.id.localeCompare(a.id, 'en', { numeric: true }))
