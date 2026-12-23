'use client'

import Link from 'next/link'
import { parseWikiText, resolveWikiLink } from '@/domain/wiki'
import { routes } from '@/config/routes'
import { useWorkspace } from '@/state/workspace-provider'

/** Shows text exactly as written. Only [[page]] references become links. */
export function LinkedText({ text }: { text: string }) {
  const { state } = useWorkspace()
  return parseWikiText(text).map((segment, index) => {
    if (segment.type === 'text') return <span key={index}>{segment.text}</span>
    const resolved = resolveWikiLink(state.items, segment.target)
    if (resolved.status === 'found') {
      return (
        <Link
          key={index}
          href={routes.wiki(resolved.page.id)}
          className="font-medium text-primary underline underline-offset-2"
        >
          {segment.label}
        </Link>
      )
    }
    if (resolved.status === 'missing')
      return (
        <span key={index} className="text-warning">
          {segment.label} (no such page)
        </span>
      )
    return (
      <span key={index} className="text-warning">
        {segment.label} ({resolved.pages.length} pages share this name:{' '}
        {resolved.pages.map((page, i) => (
          <Link key={page.id} href={routes.wiki(page.id)} className="underline">
            {i > 0 && ', '}
            {page.title}
          </Link>
        ))}
        )
      </span>
    )
  })
}
