import type { EmailTransport } from '@/domain/email-transport'

/** Hands the rendered message back for display. It has no network access. */
export const previewEmailTransport: EmailTransport = {
  mode: 'preview',
  deliver: ({ content }) => ({ outcome: 'previewed', content }),
}

export const disabledEmailTransport: EmailTransport = {
  mode: 'off',
  deliver: () => ({ outcome: 'disabled', reason: 'Email is off in this configuration.' }),
}

export const emailTransportFor = (mode: 'preview' | 'off'): EmailTransport =>
  mode === 'preview' ? previewEmailTransport : disabledEmailTransport
