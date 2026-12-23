import type { NotificationType } from './models'

export type EmailContent = { subject: string; text: string; html: string }

const events: Record<NotificationType, { label: string; summary: string; link: string }> = {
  'run.failed': {
    label: 'Run failed',
    summary: 'A demo run stopped and needs your attention.',
    link: 'View trace',
  },
  'approval.requested': {
    label: 'Approval needed',
    summary: 'A step is waiting for your review.',
    link: 'Review step',
  },
  'usage.threshold': {
    label: 'Usage threshold reached',
    summary: 'An account reached a usage threshold.',
    link: 'View account',
  },
  'mcp.disconnected': {
    label: 'MCP server disconnected',
    summary: 'A server has been offline for 60 seconds.',
    link: 'View server',
  },
  'run.succeeded': {
    label: 'Output ready',
    summary: 'A demo run finished and saved its output.',
    link: 'View output',
  },
}

/** Only these fixed sentences can reach an email. Unknown codes add nothing. */
const reasons: Record<string, string> = {
  'usage-80': 'Threshold: 80%.',
  'usage-100': 'Threshold: 100%.',
  'tests-failed': 'Reason: a simulated check did not pass.',
  'permission-denied': 'Reason: a tool permission is missing.',
  'server-offline': 'Reason: a server was offline.',
  'malformed-result': 'Reason: a tool returned an unusable result.',
  'changes-requested': 'Reason: changes were requested in review.',
}

export const escapeHtml = (value: string) =>
  value.replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c,
  )

const oneLine = (value: string) =>
  Array.from(value, (c) => (c.charCodeAt(0) < 32 || c.charCodeAt(0) === 127 ? ' ' : c))
    .join('')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 60)

export function bangkokTimestamp(at: number): string {
  const formatted = new Intl.DateTimeFormat('en-GB', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Bangkok',
  }).format(at)
  return `${formatted} (Bangkok)`
}

/** Accepts no free-form body, so prompts, artifacts and errors cannot leak into mail. */
export function renderEmail(input: {
  type: NotificationType
  scope: string
  reasonCode: string
  at: number
}): EmailContent {
  const event = events[input.type]
  const scope = oneLine(input.scope) || 'Workspace'
  const reason = reasons[input.reasonCode]
  const time = bangkokTimestamp(input.at)
  const lines = [event.summary, ...(reason ? [reason] : []), `Where: ${scope}`, `When: ${time}`]
  const subject = `[Relay] ${scope} · ${event.label}`
  const text = [
    event.label,
    '',
    ...lines,
    '',
    `${event.link}: opens Relay after you sign in.`,
    '',
    'Relay by thailabx',
  ].join('\n')
  const paragraphs = lines
    .map((line) => `<p style="margin:0 0 8px">${escapeHtml(line)}</p>`)
    .join('')
  const html =
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${escapeHtml(subject)}</title></head>` +
    `<body style="margin:0;padding:24px;background:#f8f9fc;color:#191f2d;font:15px/1.6 Arial,sans-serif">` +
    `<main style="max-width:480px;margin:0 auto;padding:24px;background:#fff;border:1px solid #e3e7ee;border-radius:14px">` +
    `<h1 style="margin:0 0 16px;font-size:20px">${escapeHtml(event.label)}</h1>${paragraphs}` +
    `<p style="margin:20px 0 0"><span style="display:inline-block;padding:8px 16px;border-radius:8px;background:#315cf6;color:#fff">${escapeHtml(event.link)}</span></p>` +
    `</main><p style="text-align:center;color:#646e81;font-size:12px">Relay by thailabx</p></body></html>`
  return { subject, text, html }
}
