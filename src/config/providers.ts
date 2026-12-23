export type ProviderMeta = {
  id: string
  name: string
  color: string
  /** Local asset. Providers without a permitted logo fall back to initials. */
  logo: string | null
  initials: string
}

export const providers: ProviderMeta[] = [
  { id: 'claude', name: 'Claude', color: '#D97755', logo: '/providers/claude.svg', initials: 'C' },
  { id: 'chatgpt', name: 'ChatGPT', color: '#0EAA85', logo: null, initials: 'GPT' },
  { id: 'gemini', name: 'Gemini', color: '#4384F8', logo: '/providers/gemini.svg', initials: 'G' },
  {
    id: 'perplexity',
    name: 'Perplexity',
    color: '#14949D',
    logo: '/providers/perplexity.svg',
    initials: 'P',
  },
]

export const providerName = (id: string) => providers.find((p) => p.id === id)?.name ?? id
