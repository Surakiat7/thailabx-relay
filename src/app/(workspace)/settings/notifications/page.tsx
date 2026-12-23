import type { Metadata } from 'next'
import { NotificationSettingsView } from '@/features/notifications/notification-settings-view'

export const metadata: Metadata = { title: 'Notification settings' }

export default function Page() {
  return <NotificationSettingsView />
}
