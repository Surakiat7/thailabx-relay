export const factoryTabs = ['dashboard', 'workflow', 'outputs', 'runs', 'settings'] as const
export type FactoryTab = (typeof factoryTabs)[number]

const query = (path: string, params: Record<string, string | null | undefined>) => {
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) if (value) search.set(key, value)
  const text = search.toString()
  return text ? `${path}?${text}` : path
}

export const routes = {
  home: '/',
  factories: '/factories',
  newFactory: '/factories/new',
  factory: (id: string, tab: FactoryTab = 'dashboard') =>
    `/factories/${encodeURIComponent(id)}${tab === 'dashboard' ? '' : `/${tab}`}`,
  run: (factoryId: string, runId: string) =>
    query(`/factories/${encodeURIComponent(factoryId)}/runs`, { run: runId }),
  output: (factoryId: string, outputId: string) =>
    query(`/factories/${encodeURIComponent(factoryId)}/outputs`, { output: outputId }),
  models: '/models',
  mcp: (serverId?: string) => query('/mcp', { server: serverId }),
  overview: '/overview',
  accounts: (profileId?: string) => query('/accounts', { profile: profileId }),
  artifacts: (itemId?: string) => query('/artifacts', { item: itemId }),
  context: (itemId?: string) => query('/context', { item: itemId }),
  wiki: (itemId?: string) => query('/wiki', { page: itemId }),
  orchestrator: '/orchestrator',
  traces: (params: { trace?: string; span?: string | null; agent?: string } = {}) =>
    query('/traces', params),
  advisor: '/advisor',
  notifications: '/notifications',
  settings: '/settings',
  help: '/help',
  notificationSettings: '/settings/notifications',
  login: '/login',
}

/** Fragments from the private preview. Anything not listed is ignored. */
export function routeFromHash(hash: string): string | null {
  const value = hash.replace(/^#/, '')
  const pages: Record<string, string> = {
    factories: routes.factories,
    models: routes.models,
    mcp: routes.mcp(),
    overview: routes.overview,
  }
  if (Object.hasOwn(pages, value)) return pages[value] ?? null
  const match =
    /^factory\/(coding|video|research)(?:\/(Dashboard|Workflow|Outputs|Runs|Settings))?$/.exec(
      value,
    )
  if (!match?.[1]) return null
  const tab = factoryTabs.find((t) => t === match[2]?.toLowerCase())
  return routes.factory(match[1], tab ?? 'dashboard')
}
