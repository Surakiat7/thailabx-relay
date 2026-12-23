import { z } from 'zod'

const optional = z.string().trim().optional()
const schema = z.object({
  NEXT_PUBLIC_RELAY_MODE: optional,
  EMAIL_MODE: optional,
})

export type DemoCapabilities = { emailMode: 'preview' | 'off'; emailWarning: string | null }

/**
 * Turns raw configuration into the only two facts the demo may know.
 * Keys and addresses are never read, so they cannot reach the browser.
 */
export function parseDemoEnv(raw: Record<string, string | undefined>): DemoCapabilities {
  const env = schema.parse(raw)
  const mode = env.NEXT_PUBLIC_RELAY_MODE || 'demo'
  if (mode === 'supabase') {
    throw new Error(
      'NEXT_PUBLIC_RELAY_MODE=supabase is planned but not built yet. Use demo. See docs/integrations.md.',
    )
  }
  if (mode !== 'demo') throw new Error('NEXT_PUBLIC_RELAY_MODE must be demo.')
  const email = env.EMAIL_MODE || 'preview'
  if (email === 'preview' || email === 'off') return { emailMode: email, emailWarning: null }
  return {
    emailMode: 'off',
    emailWarning:
      email === 'resend'
        ? 'EMAIL_MODE=resend is not available in the demo, so email is off. Set EMAIL_MODE to preview or off.'
        : 'EMAIL_MODE is not recognised, so email is off. Set EMAIL_MODE to preview or off.',
  }
}
