import { z } from 'zod'

const optional = z.string().trim().optional()
const schema = z.object({
  NEXT_PUBLIC_RELAY_MODE: optional,
  EMAIL_MODE: optional,
  APP_ORIGIN: optional,
  NEXT_PUBLIC_SUPABASE_URL: optional,
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: optional,
})

/** Safe to send to the browser. */
export type Capabilities = {
  mode: 'demo' | 'supabase'
  emailMode: 'preview' | 'off'
  emailWarning: string | null
}
/** Stays on the server. */
export type SupabaseConfig = { url: string; publishableKey: string; appOrigin: string }

function origin(name: string, value: string | undefined): string {
  const url = value && URL.canParse(value) ? new URL(value) : null
  const local = url?.hostname === 'localhost' || url?.hostname === '127.0.0.1'
  if (!url || url.pathname !== '/' || (url.protocol !== 'https:' && !local)) {
    throw new Error(`${name} must be an https origin when NEXT_PUBLIC_RELAY_MODE=supabase.`)
  }
  return url.origin
}

/** Turns raw configuration into the few facts the app may know. Errors never repeat a value. */
export function parseEnv(raw: Record<string, string | undefined>): {
  capabilities: Capabilities
  supabase: SupabaseConfig | null
} {
  const env = schema.parse(raw)
  const mode = env.NEXT_PUBLIC_RELAY_MODE || 'demo'
  if (mode !== 'demo' && mode !== 'supabase') {
    throw new Error('NEXT_PUBLIC_RELAY_MODE must be demo or supabase.')
  }
  const email = env.EMAIL_MODE || 'preview'
  const known = email === 'preview' || email === 'off'
  const capabilities: Capabilities = {
    mode,
    emailMode: known ? email : 'off',
    emailWarning: known
      ? null
      : email === 'resend'
        ? 'EMAIL_MODE=resend is not available yet, so email is off. Set EMAIL_MODE to preview or off.'
        : 'EMAIL_MODE is not recognised, so email is off. Set EMAIL_MODE to preview or off.',
  }
  if (mode === 'demo') return { capabilities, supabase: null }

  const key = env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  if (!key?.startsWith('sb_publishable_')) {
    throw new Error(
      'NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY must be a publishable key. See docs/integrations.md.',
    )
  }
  return {
    capabilities,
    supabase: {
      url: origin('NEXT_PUBLIC_SUPABASE_URL', env.NEXT_PUBLIC_SUPABASE_URL),
      publishableKey: key,
      appOrigin: origin('APP_ORIGIN', env.APP_ORIGIN),
    },
  }
}
