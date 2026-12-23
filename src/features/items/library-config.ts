import { routes } from '@/config/routes'
import type { ItemKind } from '@/domain/models'

export const libraries: Record<
  ItemKind,
  { title: string; description: string; noun: string; param: string; href: (id?: string) => string }
> = {
  artifact: {
    title: 'Artifacts',
    description: 'Files and links saved from your AI work.',
    noun: 'artifact',
    param: 'item',
    href: routes.artifacts,
  },
  context: {
    title: 'Context',
    description: 'Notes and handoffs you can carry into the next task.',
    noun: 'note',
    param: 'item',
    href: routes.context,
  },
  wiki: {
    title: 'LLM Wiki',
    description: 'Pages about how you work with large language models (LLMs).',
    noun: 'page',
    param: 'page',
    href: routes.wiki,
  },
}
