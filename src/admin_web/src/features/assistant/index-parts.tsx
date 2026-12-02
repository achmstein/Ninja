import { Check, ChevronDown, Copy, ListChecks, SquareTerminal } from 'lucide-react'
import { useT } from '@/lib/i18n'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { SettingsCard } from '@/components/kit'
import { Tip } from '@/components/tip'
import { claudeCodeCommand } from './connect'
import { PROMPTS, TOPICS, type VENDORS, copy } from './index'

/** One of the two apps, as a large tile with its logo: a radio in a pair. */
export function VendorTile({
  vendor,
  where,
  checked,
  onPick,
}: {
  vendor: (typeof VENDORS)[number]
  where: string
  checked: boolean
  onPick: () => void
}) {
  return (
    <button
      type='button'
      role='radio'
      aria-checked={checked}
      onClick={onPick}
      className={cn(
        'focus-visible:ring-ring/50 relative flex flex-col items-center gap-3 rounded-xl border px-3 py-5 text-center transition-all outline-none focus-visible:ring-[3px] sm:flex-row sm:px-4 sm:text-start',
        checked
          ? 'border-foreground bg-muted/40 ring-foreground ring-1'
          : 'hover:bg-muted/40 hover:border-foreground/30'
      )}
    >
      <span className='bg-background grid size-12 shrink-0 place-items-center rounded-xl border shadow-xs'>
        <img src={vendor.logo} alt='' className={cn('size-7', vendor.invertDark && 'dark:invert')} />
      </span>
      <span className='min-w-0 flex-1'>
        <span className='block text-base font-semibold tracking-tight'>{vendor.name}</span>
        <span className='text-muted-foreground block text-xs'>{where}</span>
      </span>
      <span
        className={cn(
          'absolute end-2.5 top-2.5 grid size-5 place-items-center rounded-full transition-all sm:static',
          checked ? 'bg-foreground text-background scale-100' : 'border-border scale-90 border'
        )}
      >
        {checked && <Check className='size-3' strokeWidth={3} />}
      </span>
    </button>
  )
}

/** Numbered steps on a thin line, fading in when the app changes. */
export function Stepper({ steps }: { steps: React.ReactNode[] }) {
  return (
    <ol className='animate-in fade-in-0 slide-in-from-bottom-1 duration-300'>
      {steps.map((step, i) => (
        <li key={i} className='relative flex gap-4 pb-6 last:pb-0'>
          {i < steps.length - 1 && <span aria-hidden className='bg-border absolute start-[13px] top-8 bottom-1 w-px' />}
          <span className='bg-foreground text-background grid size-7 shrink-0 place-items-center rounded-full text-xs font-semibold tabular-nums'>
            {i + 1}
          </span>
          <div className='min-w-0 flex-1 space-y-3 pt-1 text-sm'>{step}</div>
        </li>
      ))}
    </ol>
  )
}

export function ClaudeCode({ url }: { url: string }) {
  const t = useT()
  return (
    <Collapsible className='border-border/60 border-t'>
      <CollapsibleTrigger className='group hover:bg-muted/40 text-muted-foreground hover:text-foreground flex w-full items-center gap-3 px-5 py-3.5 text-start text-sm transition-colors'>
        <SquareTerminal className='size-4 shrink-0' />
        <span className='flex-1'>{t('assistantClaudeCodeToggle')}</span>
        <ChevronDown className='size-4 transition-transform group-data-[state=open]:rotate-180' />
      </CollapsibleTrigger>
      <CollapsibleContent>
        <div className='px-5 pt-1 pb-5'>
          <Stepper
            steps={[
              <>
                <p>{t('assistantClaudeCode1')}</p>
                <CopyField value={claudeCodeCommand(url)} copied={t('assistantCommandCopied')} />
              </>,
              t('assistantClaudeCode2'),
              t('assistantClaudeCode3'),
              t('assistantClaudeCode4'),
            ]}
          />
        </div>
      </CollapsibleContent>
    </Collapsible>
  )
}

/** Something to try first: a tap copies the question. */
export function TryAsking() {
  const t = useT()
  return (
    <SettingsCard title={t('assistantTryTitle')} description={t('assistantAskHint')}>
      <div className='space-y-4 px-5 py-4'>
        <div className='flex flex-wrap gap-2'>
          {PROMPTS.map(({ key, write }) => (
            <Tip label={write ? t('assistantWriteTag') : undefined}>
              <button
                key={key}
                type='button'
                onClick={() => copy(t(key), t('assistantPromptCopied'))}
                className='group hover:bg-accent focus-visible:ring-ring/50 bg-background inline-flex max-w-full items-center gap-2 rounded-full border px-3.5 py-2 text-start text-sm shadow-xs transition-colors outline-none focus-visible:ring-[3px]'
              >
                {write && (
                  <ListChecks className='text-muted-foreground size-3.5 shrink-0' aria-label={t('assistantWriteTag')} />
                )}
                <span className='min-w-0'>{t(key)}</span>
                <Copy className='text-muted-foreground size-3.5 shrink-0 opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100' />
              </button>
            </Tip>
          ))}
        </div>
        <p className='text-muted-foreground flex flex-wrap items-center gap-x-2 gap-y-1 text-xs'>
          <span className='flex items-center gap-1.5'>
            <ListChecks className='size-3.5' />
            {t('assistantWriteTag')}
          </span>
          <span aria-hidden>·</span>
          <span>
            {t('assistantAskAbout')} {TOPICS.map((key) => t(key)).join(' · ')}
          </span>
        </p>
      </div>
    </SettingsCard>
  )
}

/** A row that opens to its detail: what's needed now and then, folded away. */
export function Folded({
  icon: Icon,
  title,
  children,
}: {
  icon: React.ElementType
  title: string
  children: React.ReactNode
}) {
  return (
    <Collapsible>
      <CollapsibleTrigger className='group hover:bg-muted/40 flex w-full items-center gap-3 px-5 py-4 text-start text-sm font-medium transition-colors'>
        <Icon className='text-muted-foreground size-4 shrink-0' />
        <span className='flex-1'>{title}</span>
        <ChevronDown className='text-muted-foreground size-4 transition-transform group-data-[state=open]:rotate-180' />
      </CollapsibleTrigger>
      <CollapsibleContent>
        <div className='px-5 pb-5 text-sm'>{children}</div>
      </CollapsibleContent>
    </Collapsible>
  )
}

/** A value to paste elsewhere, always left to right, with its copy button. */
export function CopyField({ value, copied, large }: { value: string; copied: string; large?: boolean }) {
  const t = useT()
  return (
    <div className={cn('bg-muted/50 flex items-center gap-2 rounded-lg border', large ? 'p-2 ps-4' : 'p-1.5 ps-3')}>
      <code
        dir='ltr'
        className={cn('min-w-0 flex-1 text-left font-mono break-all', large ? 'text-sm font-medium' : 'text-xs')}
      >
        {value}
      </code>
      <Button
        type='button'
        size='sm'
        variant={large ? 'default' : 'outline'}
        className='shrink-0'
        onClick={() => copy(value, copied)}
      >
        <Copy />
        {t('copy')}
      </Button>
    </div>
  )
}
