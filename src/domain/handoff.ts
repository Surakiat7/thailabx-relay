import { addItem } from './items'
import { fail, ok, type Result } from './result'
import {
  nextId,
  type AccountProfile,
  type Handoff,
  type Output,
  type OriginSnapshot,
  type SourceSnapshot,
  type WorkspaceItem,
  type WorkspaceState,
} from './models'

export const originLabel = (origin: OriginSnapshot) =>
  origin.profileLabel ? `${origin.providerName} · ${origin.profileLabel}` : origin.providerName

export const snapshotItem = (item: WorkspaceItem): SourceSnapshot => ({
  itemId: item.id,
  kind: item.kind,
  title: item.title,
  version: item.version,
  origin: { ...item.origin },
  content: { ...item.content },
})

export const snapshotOutput = (
  output: Output,
  factoryTitle: string,
  part: 'summary' | 'body',
): SourceSnapshot => ({
  itemId: `${output.id}:${part}`,
  kind: 'output',
  title:
    part === 'summary' ? `${output.title} — approved summary` : `${output.title} — full output`,
  version: output.revision,
  origin: {
    providerId: 'relay',
    providerName: 'Relay',
    profileId: null,
    profileLabel: factoryTitle,
  },
  content: { type: 'text', text: part === 'summary' ? output.summary : output.body },
})

export function dedupeSources(sources: SourceSnapshot[]): SourceSnapshot[] {
  return [...new Map(sources.map((s) => [s.itemId, s])).values()]
}

/** Same input, same text. No timestamps or generated wording. */
export function composeHandoff(input: {
  goal: string
  from: string
  to: string
  sources: SourceSnapshot[]
}): string {
  const lines = [
    '# Relay handoff',
    '',
    `From: ${input.from}`,
    `To: ${input.to}`,
    '',
    '## Next step',
    '',
  ]
  lines.push(input.goal.trim() || '(No next step written)', '', '## Included sources', '')
  const sources = dedupeSources(input.sources)
  if (sources.length === 0) lines.push('(None selected)')
  sources.forEach((source, index) => {
    lines.push(
      `### ${index + 1}. ${source.title}`,
      `Type: ${source.kind} | Version: ${source.version} | Origin: ${originLabel(source.origin)}`,
      '',
    )
    if (source.content.type === 'link') {
      lines.push(
        source.content.url,
        'Warning: link only. The content is not included and may need the original login.',
        '',
      )
    } else lines.push(source.content.text.trimEnd(), '')
  })
  return lines.join('\n').trimEnd() + '\n'
}

/** Keep the current choice when it already differs from the source, else find a sibling profile. */
export function defaultDestination(
  state: WorkspaceState,
  source: OriginSnapshot | null,
): AccountProfile | null {
  const active = state.workspace.activeProfileByProvider
  const providerId = source?.providerId ?? 'claude'
  const siblings = state.profiles.filter((p) => p.providerId === providerId)
  const sourceId = source?.profileId ?? active[providerId]
  const current = siblings.find((p) => p.id === active[providerId])
  if (current && current.id !== sourceId) return current
  return (
    siblings.find((p) => p.id !== sourceId) ??
    state.profiles.find((p) => p.id !== sourceId && active[p.providerId] === p.id) ??
    null
  )
}

export type HandoffRequest = {
  submissionId: string
  goal: string
  from: string
  destination: OriginSnapshot
  itemIds: string[]
  reviewedText: string
}

export function createHandoff(
  state: WorkspaceState,
  request: HandoffRequest,
  at: number,
): Result<string> {
  const repeated = state.handoffs.find((h) => h.submissionId === request.submissionId)
  if (repeated) return ok(repeated.contextItemId)
  const profile = state.profiles.find((p) => p.id === request.destination.profileId)
  if (!profile) return fail('Choose an available destination account.')
  if (!request.goal.trim() && request.itemIds.length === 0) {
    return fail('Write a next step or include at least one source.')
  }
  const items = [...new Set(request.itemIds)].map((id) => state.items.find((i) => i.id === id))
  if (items.some((i) => !i))
    return fail('A selected source is no longer available. Review the list.')
  const sources = items.flatMap((i) => (i ? [snapshotItem(i)] : []))
  const destination = { ...request.destination, profileLabel: profile.label }
  const text = composeHandoff({
    goal: request.goal,
    from: request.from,
    to: originLabel(destination),
    sources,
  })
  if (text !== request.reviewedText) {
    return fail(
      'A source changed after your review. Check the updated preview, then confirm again.',
    )
  }
  state.workspace.activeProfileByProvider[profile.providerId] = profile.id
  return recordHandoff(
    state,
    {
      submissionId: request.submissionId,
      goal: request.goal.trim(),
      destinationProfile: destination,
      destinationFactory: null,
      sources,
      reviewedText: text,
    },
    `Handoff to ${originLabel(destination)}`,
    at,
  )
}

export function recordHandoff(
  state: WorkspaceState,
  data: Omit<Handoff, 'id' | 'createdAt' | 'contextItemId'>,
  title: string,
  at: number,
): Result<string> {
  const id = nextId(state, 'handoff')
  const origin = data.sources[0]?.origin ??
    data.destinationProfile ?? {
      providerId: 'relay',
      providerName: 'Relay',
      profileId: null,
      profileLabel: '',
    }
  const created = addItem(
    state,
    {
      kind: 'context',
      title,
      content: { type: 'text', text: data.reviewedText },
      origin,
      handoffId: id,
    },
    at,
  )
  if (!created.ok) return created
  state.handoffs.push({ ...data, id, createdAt: at, contextItemId: created.value })
  return created
}

export type TransferRequest = {
  submissionId: string
  outputId: string
  parts: ('summary' | 'body')[]
  destinationFactoryId: string
  destinationProfileId: string | null
  destinationProfile: OriginSnapshot | null
  goal: string
  reviewedText: string
}

/** Sends chosen parts of one finished output to another factory as its new brief. */
export function transferOutput(
  state: WorkspaceState,
  request: TransferRequest,
  at: number,
): Result<string> {
  const repeated = state.handoffs.find((h) => h.submissionId === request.submissionId)
  if (repeated) return ok(repeated.contextItemId)
  const output = state.outputs.find((o) => o.id === request.outputId)
  const from = state.factories.find((f) => f.id === output?.factoryId)
  const to = state.factories.find((f) => f.id === request.destinationFactoryId)
  if (!output || !from) return fail('This output is no longer available.')
  if (!to || to.archived || to.id === from.id) return fail('Choose another active factory.')
  if (request.parts.length === 0) return fail('Choose what to send.')
  const sources = [...new Set(request.parts)].map((part) =>
    snapshotOutput(output, from.title, part),
  )
  const text = composeHandoff({ goal: request.goal, from: from.title, to: to.title, sources })
  if (text !== request.reviewedText)
    return fail('The output changed. Review the updated preview first.')
  const recorded = recordHandoff(
    state,
    {
      submissionId: request.submissionId,
      goal: request.goal.trim(),
      destinationProfile: request.destinationProfile,
      destinationFactory: { id: to.id, title: to.title },
      sources,
      reviewedText: text,
    },
    `Handoff to ${to.title}`,
    at,
  )
  if (!recorded.ok) return recorded
  const handoff = state.handoffs.find((h) => h.contextItemId === recorded.value)
  const body = sources
    .map((s) => (s.content.type === 'text' ? s.content.text : s.content.url))
    .join('\n\n')
  to.brief = request.goal.trim() ? `${request.goal.trim()}\n\n${body}` : body
  to.briefSource = {
    handoffId: handoff?.id ?? '',
    label: `${from.title} · ${output.title}`,
    outputId: output.id,
  }
  return recorded
}
