import type { Send } from '@/state/workspace-sync'

/** Browsers cap the size of requests that outlive the page. */
const KEEPALIVE_BYTES = 60_000

export const sendWorkspace: Send = async (save, leaving) => {
  const body = JSON.stringify(save)
  const response = await fetch('/api/workspace', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body,
    keepalive: leaving && new Blob([body]).size < KEEPALIVE_BYTES,
  })
  if (response.ok) {
    const { revision } = (await response.json()) as { revision: number }
    return { kind: 'saved', revision }
  }
  if (response.status === 409) return { kind: 'conflict' }
  if (response.status === 401 || response.status === 403) return { kind: 'signed-out' }
  return { kind: 'failed' }
}
