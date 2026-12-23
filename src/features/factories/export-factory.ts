import { exportFactory } from '@/domain/factory'
import type { FactoryInstance } from '@/domain/models'

/** Creates the file in the browser. Nothing is uploaded. */
export function downloadFactory(factory: FactoryInstance) {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(exportFactory(factory), null, 2)], { type: 'application/json' }),
  )
  const link = document.createElement('a')
  link.href = url
  link.download = `${
    factory.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'factory'
  }.relay.json`
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 0)
}
