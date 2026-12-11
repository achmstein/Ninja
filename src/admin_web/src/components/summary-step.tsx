import { useState } from 'react'
import { useT } from '@/lib/i18n'
import { ConfirmDialog } from '@/components/confirm-dialog'

type Step = {
  /** The question: "Receive this delivery?" */
  title: string
  /** What is about to be posted, one fact a line: "3 lines, 4,500.00 owed to Dairy Co." */
  lines: string[]
  /** The confirm button, said as the act: "Receive" */
  confirm: string
  /** Posts it; a rejection keeps the question open, the caller having said why */
  run: () => Promise<unknown>
}

/**
 * The last look before money or stock is posted: the form's figures said
 * back in plain words, and one press to post them. A slip in a quantity or
 * an amount is seen here, before it reaches a balance.
 */
export function useSummaryStep() {
  const t = useT()
  const [step, setStep] = useState<Step | null>(null)
  const [busy, setBusy] = useState(false)

  const dialog = (
    <ConfirmDialog
      open={step != null}
      onOpenChange={(open) => !open && !busy && setStep(null)}
      title={step?.title ?? ''}
      desc={
        <ul className='text-foreground list-disc space-y-1 ps-5'>
          {(step?.lines ?? []).map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      }
      cancelBtnText={t('keepEditing')}
      confirmText={step?.confirm}
      isLoading={busy}
      handleConfirm={async () => {
        if (!step) return
        setBusy(true)
        try {
          await step.run()
          setStep(null)
        } catch {
          // The caller toasted why; the question stays for another try
        } finally {
          setBusy(false)
        }
      }}
    />
  )

  return { ask: (next: Step) => setStep(next), dialog }
}
