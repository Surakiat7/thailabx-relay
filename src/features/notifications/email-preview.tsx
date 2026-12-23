import { Notice } from '@/components/shared/page'
import type { EmailContent } from '@/domain/email-template'

export function EmailPreviewBody({ content }: { content: EmailContent }) {
  return (
    <div className="grid min-w-0 gap-3">
      <Notice>Preview only · No email sent</Notice>
      <p className="wrap-anywhere">
        <span className="text-muted-foreground">Subject:</span>{' '}
        <strong className="font-medium">{content.subject}</strong>
      </p>
      <iframe
        title="Email preview"
        sandbox=""
        srcDoc={content.html}
        className="h-88 w-full rounded-lg border bg-white"
      />
      <details>
        <summary className="font-medium">Plain text version</summary>
        <pre className="mt-2 rounded-lg bg-muted p-3 font-mono text-xs whitespace-pre-wrap wrap-anywhere">
          {content.text}
        </pre>
      </details>
    </div>
  )
}
