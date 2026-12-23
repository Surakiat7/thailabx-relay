import { NextResponse, type NextRequest } from 'next/server'
import { supabaseConfig } from '@/config/env'
import { routes } from '@/config/routes'
import { createSupabase } from '@/server/supabase'

export async function GET(request: NextRequest) {
  const supabase = await createSupabase()
  if (!supabase || !supabaseConfig) return new NextResponse(null, { status: 404 })
  const code = request.nextUrl.searchParams.get('code')
  const result = code ? await supabase.auth.exchangeCodeForSession(code) : null
  const ok = result !== null && result.error === null
  return NextResponse.redirect(
    `${supabaseConfig.appOrigin}${ok ? routes.home : `${routes.login}?error=1`}`,
  )
}
