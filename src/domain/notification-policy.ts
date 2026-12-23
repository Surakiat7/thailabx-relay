import { renderEmail } from './email-template'
import {
  nextId,
  type NotificationPreferences,
  type NotificationTarget,
  type NotificationType,
  type WorkspaceState,
} from './models'

export type DomainEvent = {
  occurrenceKey: string
  type: NotificationType
  factoryId: string | null
  reasonCode: string
  reason: string
  target: NotificationTarget
}

export type EffectiveSetting = { enabled: boolean; explanation: string }

/** The nearest explicit override wins, except that a closed channel always wins. */
export function effectiveSetting(
  preferences: NotificationPreferences,
  channel: 'inApp' | 'email',
  type: NotificationType,
  factoryId: string | null,
): EffectiveSetting {
  const name = channel === 'email' ? 'Email' : 'In-app'
  if (!preferences.channels[channel]) {
    return { enabled: false, explanation: `Muted: the ${name} channel is off for everything.` }
  }
  const override = factoryId ? preferences.factories[factoryId]?.[type]?.[channel] : undefined
  if (override !== undefined) {
    return {
      enabled: override,
      explanation: override ? 'On: set for this factory.' : 'Muted: turned off for this factory.',
    }
  }
  const enabled = preferences.events[type][channel]
  return {
    enabled,
    explanation: enabled ? 'On: workspace default.' : 'Muted: off in the workspace defaults.',
  }
}

/** Records one inbox entry and at most one simulated preview per occurrence. */
export function publishEvent(state: WorkspaceState, event: DomainEvent, at: number): void {
  const { preferences } = state
  const known = state.notifications.some((n) => n.occurrenceKey === event.occurrenceKey)
  if (!known && effectiveSetting(preferences, 'inApp', event.type, event.factoryId).enabled) {
    state.notifications.unshift({
      ...event,
      id: nextId(state, 'notice'),
      createdAt: at,
      readAt: null,
      resolvedAt: null,
    })
  }
  const previewed = state.emailPreviews.some((p) => p.occurrenceKey === event.occurrenceKey)
  if (
    known ||
    previewed ||
    state.emailMode === 'off' ||
    !effectiveSetting(preferences, 'email', event.type, event.factoryId).enabled
  ) {
    return
  }
  const factory = state.factories.find((f) => f.id === event.factoryId)
  state.emailPreviews.unshift({
    id: nextId(state, 'preview'),
    occurrenceKey: event.occurrenceKey,
    type: event.type,
    factoryId: event.factoryId,
    createdAt: at,
    ...renderEmail({
      type: event.type,
      scope: factory?.title ?? 'Workspace',
      reasonCode: event.reasonCode,
      at,
    }),
  })
}

export function resolveNotifications(
  state: WorkspaceState,
  matches: (target: NotificationTarget, type: NotificationType) => boolean,
  at: number,
): void {
  for (const notice of state.notifications) {
    if (notice.resolvedAt === null && matches(notice.target, notice.type)) {
      notice.resolvedAt = at
      notice.readAt ??= at
    }
  }
}

/** Drops queued previews for approvals that can no longer be acted on. */
export function cancelApprovalPreviews(state: WorkspaceState, approvalIds: string[]): void {
  const keys = new Set(approvalIds.map((id) => `approval:${id}`))
  state.emailPreviews = state.emailPreviews.filter((p) => !keys.has(p.occurrenceKey))
}

/**
 * Updates manual usage and announces 80% and 100% once per profile and quota window.
 * An observed reset is a fall below 80% to half of the previous value or less.
 */
export function setUsage(
  state: WorkspaceState,
  profileId: string,
  usage: number | null,
  at: number,
  providerName: string,
): void {
  const profile = state.profiles.find((p) => p.id === profileId)
  if (!profile) return
  const previous = profile.usage
  profile.usage = usage
  profile.updatedAt = at
  if (usage === null) return
  if (previous !== null && usage < 80 && usage <= previous / 2 && profile.announcedThreshold > 0) {
    startQuotaWindow(state, profileId, at)
  }
  if (usage < 80) {
    resolveNotifications(state, (t) => t.kind === 'account' && t.profileId === profileId, at)
    return
  }
  const threshold = usage >= 100 ? 100 : 80
  if (threshold <= profile.announcedThreshold) return
  profile.announcedThreshold = threshold
  publishEvent(
    state,
    {
      occurrenceKey: `usage:${profile.id}:${profile.quotaWindow}:${threshold}`,
      type: 'usage.threshold',
      factoryId: null,
      reasonCode: `usage-${threshold}`,
      reason: `${providerName} · ${profile.label} reached ${usage}% of its entered usage.`,
      target: { kind: 'account', profileId: profile.id },
    },
    at,
  )
}

export function startQuotaWindow(state: WorkspaceState, profileId: string, at: number): void {
  const profile = state.profiles.find((p) => p.id === profileId)
  if (!profile) return
  profile.quotaWindow += 1
  profile.announcedThreshold = 0
  profile.updatedAt = at
}
