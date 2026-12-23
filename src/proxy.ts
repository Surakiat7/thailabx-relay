import { NextResponse, type NextRequest } from 'next/server'
import { supabaseConfig } from '@/config/env'
import { routes } from '@/config/routes'
import { createProxySupabase } from '@/server/supabase'

/** Refreshes the session and sends visitors to sign in. Data access is checked again in the database. */
export async function proxy(request: NextRequest) {
  if (!supabaseConfig) return NextResponse.next()
  let response = NextResponse.next({ request })
  const supabase = createProxySupabase(supabaseConfig, request, () => {
    response = NextResponse.next({ request })
    return response
  })
  const { data } = await supabase.auth.getClaims()
  const { pathname } = request.nextUrl
  const open =
    pathname === routes.login || pathname.startsWith('/auth/') || pathname.startsWith('/api/')
  if (!data && !open) return NextResponse.redirect(`${supabaseConfig.appOrigin}${routes.login}`)
  return response
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|.*\\.(?:svg|webp|png|ico|txt)$).*)'],
}
