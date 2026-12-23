import {
  ActivityIcon,
  BookOpenIcon,
  BotIcon,
  BoxesIcon,
  FactoryIcon,
  FileTextIcon,
  LayoutDashboardIcon,
  LightbulbIcon,
  NetworkIcon,
  PlugIcon,
  UsersIcon,
  type LucideIcon,
} from 'lucide-react'
import { routes } from '@/config/routes'

export type NavItem = { label: string; href: string; icon: LucideIcon }

export const navigation: { label: string; items: NavItem[] }[] = [
  {
    label: 'Studio',
    items: [
      { label: 'Factory Studio', href: routes.home, icon: FactoryIcon },
      { label: 'AI models', href: routes.models, icon: BotIcon },
      { label: 'MCP servers', href: routes.mcp(), icon: PlugIcon },
    ],
  },
  {
    label: 'Workspace',
    items: [
      { label: 'Overview', href: routes.overview, icon: LayoutDashboardIcon },
      { label: 'Accounts', href: routes.accounts(), icon: UsersIcon },
      { label: 'Artifacts', href: routes.artifacts(), icon: BoxesIcon },
      { label: 'Context', href: routes.context(), icon: FileTextIcon },
      { label: 'LLM Wiki', href: routes.wiki(), icon: BookOpenIcon },
    ],
  },
  {
    label: 'Agents',
    items: [
      { label: 'Orchestrator', href: routes.orchestrator, icon: NetworkIcon },
      { label: 'Agent traces', href: routes.traces(), icon: ActivityIcon },
      { label: 'Advisor', href: routes.advisor, icon: LightbulbIcon },
    ],
  },
]

export const isCurrent = (href: string, pathname: string) =>
  href === routes.home
    ? pathname === routes.home || pathname.startsWith(routes.factories)
    : pathname === href || pathname.startsWith(`${href}/`)
