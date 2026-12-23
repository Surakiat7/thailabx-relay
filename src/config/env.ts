import 'server-only'
import { parseDemoEnv } from './env-schema'

export const demoCapabilities = parseDemoEnv({
  NEXT_PUBLIC_RELAY_MODE: process.env.NEXT_PUBLIC_RELAY_MODE,
  EMAIL_MODE: process.env.EMAIL_MODE,
})
