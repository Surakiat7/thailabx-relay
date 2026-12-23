import type { WorkspaceItem } from './models'

export type LinkResolution =
  | { status: 'found'; page: WorkspaceItem }
  | { status: 'missing' }
  | { status: 'ambiguous'; pages: WorkspaceItem[] }

export type WikiSegment =
  { type: 'text'; text: string } | { type: 'link'; target: string; label: string }

const normalize = (name: string) =>
  name.trim().replace(/\.md$/i, '').trim().normalize('NFC').toLocaleLowerCase('en')

/** Splits text into inert segments. Links use [[Page]] or [[Page|Label]]. */
export function parseWikiText(text: string): WikiSegment[] {
  const segments: WikiSegment[] = []
  let cursor = 0
  for (const match of text.matchAll(/\[\[([^[\]|\n]+)(?:\|([^[\]\n]+))?\]\]/g)) {
    if (match.index > cursor) segments.push({ type: 'text', text: text.slice(cursor, match.index) })
    const target = (match[1] ?? '').trim()
    segments.push({ type: 'link', target, label: (match[2] ?? target).trim() })
    cursor = match.index + match[0].length
  }
  if (cursor < text.length) segments.push({ type: 'text', text: text.slice(cursor) })
  return segments
}

/** Exact titles win over aliases. Two equal candidates are reported, never guessed. */
export function resolveWikiLink(pages: WorkspaceItem[], target: string): LinkResolution {
  const key = normalize(target)
  const wiki = pages.filter((p) => p.kind === 'wiki')
  const byTitle = wiki.filter((p) => normalize(p.title) === key)
  const matches =
    byTitle.length > 0 ? byTitle : wiki.filter((p) => p.aliases.some((a) => normalize(a) === key))
  const [first] = matches
  if (!first) return { status: 'missing' }
  return matches.length === 1
    ? { status: 'found', page: first }
    : { status: 'ambiguous', pages: matches }
}

export function linkTargets(item: WorkspaceItem): string[] {
  if (item.content.type !== 'text') return []
  return parseWikiText(item.content.text).flatMap((s) => (s.type === 'link' ? [s.target] : []))
}

/** One hop only, so cyclic pages cannot cause recursion. */
export function backlinks(items: WorkspaceItem[], pageId: string): WorkspaceItem[] {
  return items.filter(
    (item) =>
      item.id !== pageId &&
      linkTargets(item).some((target) => {
        const link = resolveWikiLink(items, target)
        return link.status === 'found' && link.page.id === pageId
      }),
  )
}
