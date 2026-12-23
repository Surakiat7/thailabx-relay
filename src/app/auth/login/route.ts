import { NextResponse } from 'next/server'
import { supabaseConfig } from '@/config/env'
import { routes } from '@/config/routes'
import { createSupabase } from '@/server/supabase'

export const dynamic = 'force-dynamic'

/** Starts Google sign-in. Redirects use the configured origin, never the request's Host header. */
export async function GET() {
  const supabase = await createSupabase()
  if (!supabase || !supabaseConfig) return new NextResponse(null, { status: 404 })
  const { appOrigin } = supabaseConfig
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: `${appOrigin}/auth/callback`,
      queryParams: { prompt: 'select_account' },
    },
  })
  return NextResponse.redirect(
    error || !data.url ? `${appOrigin}${routes.login}?error=1` : data.url,
  )
}
