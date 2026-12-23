import { fail, ok, type Result } from './result'
import {
  nextId,
  type ItemContent,
  type ItemKind,
  type OriginSnapshot,
  type WorkspaceItem,
  type WorkspaceState,
} from './models'

export const MAX_TEXT_LENGTH = 200_000
export const MAX_IMPORT_BYTES = 3 * 1024 * 1024
const importableExtensions = [
  'txt',
  'md',
  'json',
  'ts',
  'tsx',
  'js',
  'jsx',
  'py',
  'css',
  'html',
  'svg',
  'csv',
  'yaml',
  'yml',
  'sql',
]

export function parseReferenceUrl(raw: string): Result<string> {
  let url: URL
  try {
    url = new URL(raw.trim())
  } catch {
    return fail('Enter a complete HTTPS address.')
  }
  if (url.protocol !== 'https:') return fail('Only HTTPS links can be saved.')
  if (url.username || url.password) return fail('Remove the sign-in details from this link.')
  const sensitive = [...url.searchParams.keys()].some((key) =>
    /^(access_?token|token|api_?key|key|secret|password|sig|signature|auth)$/i.test(key),
  )
  if (sensitive) return fail('This link appears to contain a credential. Remove it first.')
  return ok(url.toString())
}

export function checkItemInput(title: string, content: ItemContent): Result<ItemContent> {
  if (!title.trim()) return fail('Enter a title.')
  if (title.trim().length > 160) return fail('Use a title of 160 characters or fewer.')
  if (content.type === 'link') {
    const url = parseReferenceUrl(content.url)
    return url.ok ? ok({ type: 'link', url: url.value }) : url
  }
  if (!content.text.trim()) return fail('Add some content to save.')
  if (content.text.length > MAX_TEXT_LENGTH) return fail('This text is too long for the demo.')
  return ok(content)
}

export type NewItem = {
  kind: ItemKind
  title: string
  content: ItemContent
  origin: OriginSnapshot
  aliases?: string[]
  factoryId?: string | null
  runId?: string | null
  handoffId?: string | null
}

export function addItem(state: WorkspaceState, input: NewItem, at: number): Result<string> {
  const checked = checkItemInput(input.title, input.content)
  if (!checked.ok) return checked
  const item: WorkspaceItem = {
    id: nextId(state, input.kind),
    workspaceId: state.workspace.id,
    kind: input.kind,
    title: input.title.trim(),
    content: checked.value,
    origin: { ...input.origin },
    aliases: input.aliases ?? [],
    version: 1,
    createdAt: at,
    updatedAt: at,
    factoryId: input.factoryId ?? null,
    runId: input.runId ?? null,
    handoffId: input.handoffId ?? null,
  }
  state.items.push(item)
  return ok(item.id)
}

export function updateItem(
  state: WorkspaceState,
  id: string,
  input: { title: string; content: ItemContent; aliases?: string[] },
  at: number,
): Result<string> {
  const item = state.items.find((i) => i.id === id)
  if (!item) return fail('This item no longer exists.')
  const checked = checkItemInput(input.title, input.content)
  if (!checked.ok) return checked
  item.title = input.title.trim()
  item.content = checked.value
  if (input.aliases) item.aliases = input.aliases.map((a) => a.trim()).filter(Boolean)
  item.version += 1
  item.updatedAt = at
  return ok(id)
}

/** Runs before any file is read, so an oversized batch never reaches memory. */
export function checkImportBatch(files: { name: string; size: number }[]): Result {
  if (files.length === 0) return fail('Choose at least one file.')
  const total = files.reduce((sum, file) => sum + file.size, 0)
  if (total > MAX_IMPORT_BYTES) return fail('Choose files totalling 3 MB or less.')
  for (const file of files) {
    const extension = file.name.split('.').pop()?.toLowerCase() ?? ''
    if (!importableExtensions.includes(extension)) {
      return fail(`“${file.name}” is not a supported text format. Nothing was imported.`)
    }
    if (file.size === 0) return fail(`“${file.name}” is empty. Nothing was imported.`)
  }
  return ok(undefined)
}
