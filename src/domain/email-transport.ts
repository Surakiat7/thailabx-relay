import type { EmailContent } from './email-template'

export type EmailReceipt =
  { outcome: 'previewed'; content: EmailContent } | { outcome: 'disabled'; reason: string }

/**
 * Boundary for a future server-only Resend transport. There is deliberately no
 * recipient field: the destination is server configuration, never caller input.
 */
export interface EmailTransport {
  readonly mode: 'preview' | 'off'
  deliver(message: { idempotencyKey: string; content: EmailContent }): EmailReceipt
}
