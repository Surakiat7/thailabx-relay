import { fail, ok, type Result } from './result'
import { nextId, type AccountProfile, type OriginSnapshot, type WorkspaceState } from './models'

export const foldLabel = (label: string) => label.trim().normalize('NFC').toLocaleLowerCase('en')

export function parseUsage(raw: string): Result<number | null> {
  const value = raw.trim()
  if (value === '') return ok(null)
  if (!/^\d{1,3}$/.test(value) || Number(value) > 100) {
    return fail('Usage must be a whole number from 0 to 100, or left blank if unknown.')
  }
  return ok(Number(value))
}

function checkProfile(
  state: WorkspaceState,
  providerId: string,
  label: string,
  usage: number | null,
  ignoreId?: string,
): Result<string> {
  const clean = label.trim()
  if (!providerId) return fail('Choose a provider.')
  if (!clean) return fail('Enter an account label.')
  if (clean.length > 60) return fail('Use a label of 60 characters or fewer.')
  if (/@/.test(clean)) return fail('Use a friendly label. Email addresses are not needed here.')
  if (usage !== null && (!Number.isInteger(usage) || usage < 0 || usage > 100)) {
    return fail('Usage must be from 0 to 100, or unknown.')
  }
  const duplicate = state.profiles.some(
    (p) =>
      p.id !== ignoreId && p.providerId === providerId && foldLabel(p.label) === foldLabel(clean),
  )
  return duplicate ? fail(`“${clean}” already exists for this provider.`) : ok(clean)
}

export function addProfile(
  state: WorkspaceState,
  input: { providerId: string; label: string; usage: number | null },
  at: number,
): Result<string> {
  const checked = checkProfile(state, input.providerId, input.label, input.usage)
  if (!checked.ok) return checked
  const profile: AccountProfile = {
    id: nextId(state, 'profile'),
    workspaceId: state.workspace.id,
    providerId: input.providerId,
    label: checked.value,
    usage: null,
    quotaWindow: 1,
    announcedThreshold: 0,
    updatedAt: at,
  }
  state.profiles.push(profile)
  state.workspace.activeProfileByProvider[input.providerId] ??= profile.id
  return ok(profile.id)
}

export function renameProfile(
  state: WorkspaceState,
  id: string,
  label: string,
  at: number,
): Result<string> {
  const profile = state.profiles.find((p) => p.id === id)
  if (!profile) return fail('This account no longer exists.')
  const checked = checkProfile(state, profile.providerId, label, profile.usage, id)
  if (!checked.ok) return checked
  profile.label = checked.value
  profile.updatedAt = at
  return ok(id)
}

/** Changes the destination of exactly one provider. Nothing else may move. */
export function selectProfile(state: WorkspaceState, id: string): Result<string> {
  const profile = state.profiles.find((p) => p.id === id)
  if (!profile) return fail('This account no longer exists.')
  state.workspace.activeProfileByProvider[profile.providerId] = profile.id
  return ok(id)
}

export function removeProfile(state: WorkspaceState, id: string): Result<string> {
  const profile = state.profiles.find((p) => p.id === id)
  if (!profile) return fail('This account no longer exists.')
  state.profiles = state.profiles.filter((p) => p.id !== id)
  const active = state.workspace.activeProfileByProvider
  if (active[profile.providerId] === id) {
    const fallback = state.profiles.find((p) => p.providerId === profile.providerId)
    if (fallback) active[profile.providerId] = fallback.id
    else delete active[profile.providerId]
  }
  return ok(id)
}

export function originFromProfile(profile: AccountProfile, providerName: string): OriginSnapshot {
  return {
    providerId: profile.providerId,
    providerName,
    profileId: profile.id,
    profileLabel: profile.label,
  }
}
