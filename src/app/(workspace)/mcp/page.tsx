import type { Metadata } from 'next'
import { McpView } from '@/features/mcp/mcp-view'

export const metadata: Metadata = { title: 'MCP servers' }

export default function Page() {
  return <McpView />
}
