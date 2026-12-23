import { describe, expect, it } from 'vitest'
import { providerName } from '@/config/providers'
import { parseUsage } from '@/domain/accounts'
import { recommend } from '@/domain/advisor'
import { composeHandoff, defaultDestination, snapshotItem } from '@/domain/handoff'
import { checkImportBatch, MAX_IMPORT_BYTES, parseReferenceUrl } from '@/domain/items'
import { elapsedMs, failedSpan, orderSpans, traceTokens } from '@/domain/traces'
import { backlinks, parseWikiText, resolveWikiLink } from '@/domain/wiki'
import { createHarness, type Harness } from './harness'

const advice = (h: Harness) => recommend(h.state, providerName)
const claudeWork = {
  providerId: 'claude',
  providerName: 'Claude',
  profileId: 'claude-work',
  profileLabel: 'Work',
}

function handoffRequest(h: Harness, itemIds: string[], goal: string, submissionId = 'submit-1') {
  const sources = itemIds.flatMap((id) =>
    h.state.items.filter((i) => i.id === id).map(snapshotItem),
  )
  return {
    submissionId,
    goal,
    from: 'Claude · Personal',
    destination: claudeWork,
    itemIds,
    reviewedText: composeHandoff({ goal, from: 'Claude · Personal', to: 'Claude · Work', sources }),
  }
}

describe('accounts', () => {
  it('changes only one provider target when switching', () => {
    const h = createHarness()
    const before = h.state
    expect(advice(h)).toHaveLength(2)
    h.run({ type: 'profile.select', id: 'claude-work' })
    expect(h.state.workspace.activeProfileByProvider).toEqual({
      ...before.workspace.activeProfileByProvider,
      claude: 'claude-work',
    })
    expect(h.state.items).toEqual(before.items)
    expect(h.state.profiles).toEqual(before.profiles)
    expect(advice(h).map((r) => r.rule)).toEqual(['failed-trace'])
  })

  it('rejects duplicate labels after trimming and case folding, per provider', () => {
    const h = createHarness()
    const before = h.state
    expect(
      h.attempt({ type: 'profile.add', providerId: 'claude', label: '  wORK ', usage: null }).ok,
    ).toBe(false)
    expect(h.state).toBe(before)
    expect(
      h.attempt({ type: 'profile.add', providerId: 'gemini', label: 'Work', usage: null }).ok,
    ).toBe(true)
  })

  it('keeps unknown usage separate from zero', () => {
    expect(parseUsage('')).toEqual({ ok: true, value: null })
    expect(parseUsage('0')).toEqual({ ok: true, value: 0 })
    for (const bad of ['101', '-1', '4.5', 'abc', '1e1']) expect(parseUsage(bad).ok).toBe(false)
  })

  it('falls back when the active account is removed and keeps authorship', () => {
    const h = createHarness()
    h.run({ type: 'profile.remove', id: 'claude-personal' })
    expect(h.state.workspace.activeProfileByProvider.claude).toBe('claude-work')
    expect(h.state.items[0]?.origin.profileLabel).toBe('Personal')
    h.run({ type: 'profile.remove', id: 'claude-work' })
    expect(h.state.workspace.activeProfileByProvider).not.toHaveProperty('claude')
  })

  it('keeps the original label on saved work after a rename', () => {
    const h = createHarness()
    h.run({ type: 'profile.edit', id: 'claude-personal', label: 'Home', usage: 82 })
    expect(h.state.items[0]?.origin.profileLabel).toBe('Personal')
  })
})

describe('items', () => {
  it('accepts plain HTTPS references only', () => {
    expect(parseReferenceUrl('https://example.com/doc').ok).toBe(true)
    for (const bad of [
      'http://example.com',
      'javascript:alert(1)',
      'data:text/html,hi',
      'https://user:pass@example.com',
      'https://example.com/?access_token=x',
      'nope',
    ]) {
      expect(parseReferenceUrl(bad).ok, bad).toBe(false)
    }
  })

  it('checks a whole import batch before reading it', () => {
    expect(checkImportBatch([{ name: 'a.md', size: 10 }]).ok).toBe(true)
    expect(
      checkImportBatch([
        { name: 'a.md', size: MAX_IMPORT_BYTES },
        { name: 'b.md', size: 1 },
      ]).ok,
    ).toBe(false)
    expect(
      checkImportBatch([
        { name: 'a.md', size: 10 },
        { name: 'b.exe', size: 1 },
      ]).ok,
    ).toBe(false)
  })

  it('writes nothing when one item in a batch is invalid', () => {
    const h = createHarness()
    const before = h.state
    const base = { kind: 'artifact' as const, origin: claudeWork }
    const result = h.attempt({
      type: 'item.add',
      items: [
        { ...base, title: 'Good', content: { type: 'text', text: 'x' } },
        { ...base, title: '', content: { type: 'text', text: 'x' } },
      ],
    })
    expect(result.ok).toBe(false)
    expect(h.state).toBe(before)
  })
})

describe('handoff', () => {
  it('defaults to a sibling account and respects a valid current choice', () => {
    const h = createHarness()
    const source = h.state.items[0]?.origin ?? null
    expect(defaultDestination(h.state, source)?.id).toBe('claude-work')
    h.run({ type: 'profile.select', id: 'claude-work' })
    expect(defaultDestination(h.state, source)?.id).toBe('claude-work')
  })

  it('creates one immutable record even when submitted twice', () => {
    const h = createHarness()
    const request = handoffRequest(
      h,
      ['artifact-dashboard-layout', 'wiki-session-isolation'],
      'Continue',
    )
    const first = h.run({ type: 'handoff.create', request })
    expect(h.run({ type: 'handoff.create', request })).toBe(first)
    expect(h.state.handoffs).toHaveLength(1)
    const entry = h.state.items.find((i) => i.id === first)
    expect(entry).toMatchObject({
      kind: 'context',
      title: 'Handoff to Claude · Work',
      content: { text: request.reviewedText },
    })
    const saved = structuredClone(h.state.handoffs[0])
    h.run({
      type: 'item.update',
      id: 'artifact-dashboard-layout',
      title: 'Changed',
      content: { type: 'text', text: 'new' },
    })
    h.run({
      type: 'item.update',
      id: first,
      title: 'Edited note',
      content: { type: 'text', text: 'edited' },
    })
    expect(h.state.handoffs[0]).toEqual(saved)
  })

  it('refuses a source that changed after review', () => {
    const h = createHarness()
    const request = handoffRequest(h, ['artifact-dashboard-layout'], 'Continue')
    h.run({
      type: 'item.update',
      id: 'artifact-dashboard-layout',
      title: 'Dashboard layout.tsx',
      content: { type: 'text', text: 'v2' },
    })
    const before = h.state
    expect(h.attempt({ type: 'handoff.create', request }).ok).toBe(false)
    expect(h.state).toBe(before)
  })

  it('warns about link-only sources, removes repeats and stays deterministic', () => {
    const link = {
      itemId: 'x',
      kind: 'artifact' as const,
      title: 'Doc',
      version: 1,
      origin: claudeWork,
      content: { type: 'link' as const, url: 'https://example.com/' },
    }
    const input = { goal: 'Go', from: 'A', to: 'B', sources: [link, link] }
    const text = composeHandoff(input)
    expect(text).toContain('Warning: link only')
    expect(text.match(/### /g)).toHaveLength(1)
    expect(composeHandoff(input)).toBe(text)
  })
})

describe('wiki', () => {
  const h = createHarness()
  it('resolves titles, aliases and .md, and handles cycles', () => {
    for (const name of ['Session isolation', 'session isolation.md', 'Profile boundary']) {
      expect(resolveWikiLink(h.state.items, name)).toMatchObject({
        status: 'found',
        page: { id: 'wiki-session-isolation' },
      })
    }
    expect(resolveWikiLink(h.state.items, 'Nowhere').status).toBe('missing')
    expect(backlinks(h.state.items, 'wiki-session-isolation').map((i) => i.id)).toEqual([
      'context-design-decisions',
      'wiki-handoff-checklist',
    ])
    expect(backlinks(h.state.items, 'wiki-handoff-checklist').map((i) => i.id)).toEqual([
      'wiki-session-isolation',
    ])
  })

  it('reports an ambiguous name instead of guessing', () => {
    const extra = createHarness()
    extra.run({
      type: 'item.add',
      items: [
        {
          kind: 'wiki',
          title: 'SESSION ISOLATION',
          content: { type: 'text', text: 'x' },
          origin: claudeWork,
        },
      ],
    })
    expect(resolveWikiLink(extra.state.items, 'Session isolation').status).toBe('ambiguous')
  })

  it('keeps HTML as plain text segments', () => {
    expect(parseWikiText('<img src=x onerror=alert(1)> [[A|B]]')).toEqual([
      { type: 'text', text: '<img src=x onerror=alert(1)> ' },
      { type: 'link', target: 'A', label: 'B' },
    ])
  })
})

describe('traces', () => {
  const h = createHarness()
  const find = (id: string) => {
    const trace = h.state.traces.find((t) => t.id === id)
    return trace ?? expect.fail(id)
  }
  it('uses outer bounds for overlapping spans and reported tokens once', () => {
    const parallel = find('trace-api')
    expect(elapsedMs(parallel, h.now)).toBe(96_000)
    expect(traceTokens(parallel)).toBe(3150)
    expect(traceTokens({ ...parallel, reportedTokens: null })).toBe(3150)
    expect(traceTokens(find('trace-auth'))).toBe(4280)
  })
  it('points at the failed step and orders spans the same way every time', () => {
    const failed = find('trace-tests')
    expect(failedSpan(failed)).toMatchObject({ name: 'Load authentication fixture' })
    expect(orderSpans([...failed.spans].reverse())).toEqual(orderSpans(failed.spans))
  })
})
