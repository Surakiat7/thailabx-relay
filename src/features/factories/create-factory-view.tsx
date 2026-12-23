'use client'

import { useRouter } from 'next/navigation'
import { useState, type FormEvent } from 'react'
import { TextField } from '@/components/shared/fields'
import { PageHeader } from '@/components/shared/page'
import { Button } from '@/components/ui/button'
import { routes } from '@/config/routes'
import { demoRepository } from '@/data/demo/demo-repository'
import { cn } from '@/lib/utils'
import { useCommand } from '@/state/workspace-provider'
import { FactoryCover } from './factory-visuals'
import { ImportFactoryButton } from './import-factory-button'

const templates = demoRepository.listTemplates()

export function CreateFactoryView() {
  const command = useCommand()
  const router = useRouter()
  const [templateId, setTemplateId] = useState('blank')
  const [title, setTitle] = useState('')
  const submit = (event: FormEvent) => {
    event.preventDefault()
    const template = templates.find((t) => t.templateId === templateId)
    if (!template) return
    const result = command({ type: 'factory.create', template, title }, 'Factory created')
    if (result.ok) router.push(routes.factory(result.value))
  }
  return (
    <form onSubmit={submit} className="grid gap-6">
      <PageHeader
        title="Create factory"
        description="Start from a template or build your own."
        actions={<ImportFactoryButton />}
      />
      <TextField
        label="Factory name"
        className="max-w-md"
        value={title}
        required
        maxLength={60}
        placeholder="Market Research Lab"
        onChange={(e) => setTitle(e.target.value)}
      />
      <fieldset>
        <legend className="mb-3 font-medium">Template</legend>
        <div className="grid gap-4 cards:grid-cols-2 wide:grid-cols-4">
          {templates.map((template) => (
            <label
              key={template.templateId}
              className={cn(
                'cursor-pointer overflow-hidden rounded-panel border bg-card shadow-panel has-focus-visible:outline-2 has-focus-visible:outline-ring',
                templateId === template.templateId && 'border-primary ring-2 ring-primary/25',
              )}
            >
              <FactoryCover factory={template} />
              <span className="flex items-start gap-2.5 p-4">
                <input
                  type="radio"
                  name="template"
                  aria-label={template.title}
                  checked={templateId === template.templateId}
                  onChange={() => setTemplateId(template.templateId)}
                  className="mt-1 accent-primary"
                />
                <span>
                  <span className="block font-semibold">{template.title}</span>
                  <span className="mt-0.5 block text-muted-foreground">{template.description}</span>
                </span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <p className="text-muted-foreground">
        New factories start without tool permissions. You review the models and tools before the
        first run.
      </p>
      <div className="flex gap-2">
        <Button type="submit">Create factory</Button>
        <Button type="button" variant="outline" onClick={() => router.push(routes.factories)}>
          Cancel
        </Button>
      </div>
    </form>
  )
}
