import 'server-only'
import { parseEnv } from './env-schema'

export const { capabilities, supabase: supabaseConfig } = parseEnv({
  NEXT_PUBLIC_RELAY_MODE: process.env.NEXT_PUBLIC_RELAY_MODE,
  EMAIL_MODE: process.env.EMAIL_MODE,
  APP_ORIGIN: process.env.APP_ORIGIN,
  NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
})
