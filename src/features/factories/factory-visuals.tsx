import {
  BookOpenIcon,
  ClapperboardIcon,
  CodeIcon,
  LayersIcon,
  SearchIcon,
  SparklesIcon,
  type LucideIcon,
} from 'lucide-react'
import type { FactoryIcon, FactoryInstance } from '@/domain/models'
import { cn } from '@/lib/utils'

export const factoryIconMap: Record<FactoryIcon, { icon: LucideIcon; label: string }> = {
  code: { icon: CodeIcon, label: 'Code' },
  film: { icon: ClapperboardIcon, label: 'Film' },
  search: { icon: SearchIcon, label: 'Search' },
  layers: { icon: LayersIcon, label: 'Layers' },
  sparkles: { icon: SparklesIcon, label: 'Sparkles' },
  book: { icon: BookOpenIcon, label: 'Book' },
}

type Look = Pick<FactoryInstance, 'icon' | 'accent'>

export function FactoryMark({ factory, className }: { factory: Look; className?: string }) {
  const { icon: Icon } = factoryIconMap[factory.icon]
  return (
    <span
      aria-hidden
      style={{ background: factory.accent }}
      className={cn('grid size-9 shrink-0 place-items-center rounded-lg text-white', className)}
    >
      <Icon className="size-1/2" />
    </span>
  )
}

/** One sheet holds three stacked covers. Factories without one use their own colour. */
export function FactoryCover({ factory }: { factory: Look & Pick<FactoryInstance, 'coverBand'> }) {
  if (factory.coverBand === null) {
    return (
      <div
        className="grid aspect-[3/1] place-items-center"
        style={{ background: `color-mix(in srgb, ${factory.accent} 14%, white)` }}
      >
        <FactoryMark factory={factory} className="size-12" />
      </div>
    )
  }
  return (
    <div
      aria-hidden
      className="aspect-[3/1] bg-[url(/covers.webp)] bg-size-[100%_300%]"
      style={{ backgroundPosition: `0 ${factory.coverBand * 50}%` }}
    />
  )
}
