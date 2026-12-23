import type { AgentRun, Span, UsageUnits } from './models'

/** Wall-clock time between the outer bounds. Parallel spans are never summed. */
export function elapsedMs(
  run: Pick<AgentRun, 'startedAt' | 'endedAt' | 'spans'>,
  now: number,
): number {
  const starts = [run.startedAt, ...run.spans.map((s) => s.startedAt)]
  const end = run.endedAt ?? now
  return Math.max(0, end - Math.min(...starts))
}

export const spanDuration = (span: Span, now: number) =>
  Math.max(0, (span.endedAt ?? now) - span.startedAt)

/** Only leaf spans count, because a parent repeats what its children already reported. */
export function leafUsage(spans: Span[]): UsageUnits {
  const parents = new Set(spans.map((s) => s.parentId))
  const total: UsageUnits = {}
  for (const span of spans) {
    if (parents.has(span.id)) continue
    for (const unit of ['tokens', 'images', 'audioSeconds', 'videoSeconds'] as const) {
      const value = span.usage[unit]
      if (value !== undefined) total[unit] = (total[unit] ?? 0) + value
    }
  }
  return total
}

export const traceTokens = (run: AgentRun): number | null =>
  run.reportedTokens ?? leafUsage(run.spans).tokens ?? null

export const failedSpan = (run: AgentRun): Span | null =>
  run.spans.findLast((s) => s.status === 'failed' && s.parentId !== null) ??
  run.spans.findLast((s) => s.status === 'failed') ??
  null

/** Parents first, then children by start time, with a depth for indentation. */
export function orderSpans(spans: Span[]): { span: Span; depth: number }[] {
  const ordered: { span: Span; depth: number }[] = []
  const seen = new Set<string>()
  const visit = (parentId: string | null, depth: number) => {
    const children = spans
      .filter((s) => s.parentId === parentId && !seen.has(s.id))
      .sort(
        (a, b) => a.startedAt - b.startedAt || a.id.localeCompare(b.id, 'en', { numeric: true }),
      )
    for (const span of children) {
      seen.add(span.id)
      ordered.push({ span, depth })
      visit(span.id, depth + 1)
    }
  }
  visit(null, 0)
  return ordered
}
