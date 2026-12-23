import '@fontsource-variable/inter'
import '@fontsource-variable/noto-sans-thai'
import './globals.css'

import type { Metadata, Viewport } from 'next'
import type { ReactNode } from 'react'
import { Toaster } from '@/components/ui/sonner'
import { TooltipProvider } from '@/components/ui/tooltip'
import { demoCapabilities } from '@/config/env'
import { WorkspaceProvider } from '@/state/workspace-provider'

export const metadata: Metadata = {
  title: { default: 'Relay · thailabx', template: '%s · Relay · thailabx' },
  description: 'A personal AI workspace. Interactive demo.',
  icons: { icon: '/relay.svg' },
  robots: { index: false, follow: false },
}
export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#f8f9fc' }

/** The provider sits here so visiting the sign-in preview does not drop the session. */
export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <WorkspaceProvider capabilities={demoCapabilities}>
          <TooltipProvider>{children}</TooltipProvider>
          <Toaster theme="light" position="bottom-right" />
        </WorkspaceProvider>
      </body>
    </html>
  )
}
