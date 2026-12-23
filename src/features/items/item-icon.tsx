import {
  BookOpenIcon,
  FileCodeIcon,
  FileImageIcon,
  FileJsonIcon,
  FileTextIcon,
  LinkIcon,
  type LucideProps,
} from 'lucide-react'
import type { WorkspaceItem } from '@/domain/models'

export function ItemIcon({ item, ...props }: { item: WorkspaceItem } & LucideProps) {
  const extension = item.title.split('.').at(-1)?.toLowerCase() ?? ''
  if (item.content.type === 'link') return <LinkIcon aria-hidden {...props} />
  if (item.kind === 'wiki') return <BookOpenIcon aria-hidden {...props} />
  if (['ts', 'tsx', 'js', 'jsx', 'py', 'css', 'html', 'sql'].includes(extension))
    return <FileCodeIcon aria-hidden {...props} />
  if (extension === 'json') return <FileJsonIcon aria-hidden {...props} />
  if (extension === 'svg') return <FileImageIcon aria-hidden {...props} />
  return <FileTextIcon aria-hidden {...props} />
}
