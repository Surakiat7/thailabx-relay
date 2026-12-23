import { failedSpan } from './traces'
import type { WorkspaceState } from './models'

export type Recommendation = {
  key: string
  rule: 'high-usage' | 'link-only' | 'failed-trace'
  entityId: string
  title: string
  why: string
  action: string
}

export const HIGH_USAGE = 80

/** Suggestions are always derived. There is no stored list to fall out of date. */
export function recommend(
  state: WorkspaceState,
  providerName: (id: string) => string,
): Recommendation[] {
  const active = new Set(Object.values(state.workspace.activeProfileByProvider))
  const usage = state.profiles.flatMap((p): Recommendation[] =>
    active.has(p.id) && p.usage !== null && p.usage >= HIGH_USAGE
      ? [
          {
            key: `high-usage:${p.id}`,
            rule: 'high-usage',
            entityId: p.id,
            title: `${providerName(p.providerId)} · ${p.label} is at ${p.usage}%`,
            why: `The selected account is at or above ${HIGH_USAGE}% of the usage you entered.`,
            action: 'Choose another account',
          },
        ]
      : [],
  )
  const links = state.items.flatMap((i): Recommendation[] =>
    i.kind === 'artifact' && i.content.type === 'link'
      ? [
          {
            key: `link-only:${i.id}`,
            rule: 'link-only',
            entityId: i.id,
            title: `“${i.title}” is link only`,
            why: 'Relay has the address but no saved copy. The link may need the original login.',
            action: 'Open and save a copy',
          },
        ]
      : [],
  )
  const failures = state.traces.flatMap((t): Recommendation[] =>
    t.status === 'failed'
      ? [
          {
            key: `failed-trace:${t.id}`,
            rule: 'failed-trace',
            entityId: t.id,
            title: `${t.task} failed`,
            why: `${t.agent} stopped at “${failedSpan(t)?.name ?? 'an unknown step'}”.`,
            action: 'Inspect the failed step',
          },
        ]
      : [],
  )
  return [...usage, ...links, ...failures]
}
