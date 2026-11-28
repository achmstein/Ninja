import { useState } from 'react'
import { CircleHelp, ListChecks, Lock, ShieldCheck, Unplug } from 'lucide-react'
import { PLATFORM_NAME, useApiOrigin, useBrandName } from '@/lib/brand'
import { useT, type TranslationKey } from '@/lib/i18n'
import { toast } from '@/lib/toast'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { InfoTip } from '@/components/info-tip'
import { SettingsCard } from '@/components/kit'
import { Main } from '@/components/layout/main'
import { PageHeader } from '@/components/page-header'
import { MCP_CLIENT_ID, mcpUrl } from './connect'
import { ClaudeCode, CopyField, Folded, Stepper, TryAsking, VendorTile } from './index-parts'
import { PersonalityCard } from './personality-card'
import { RoutinesCard } from './routines'

type Vendor = 'claude' | 'chatgpt'

export const VENDORS: {
  key: Vendor
  name: string
  logo: string
  /** The logo is black on its own: it turns white on a dark card */
  invertDark?: boolean
  where: TranslationKey
}[] = [
  {
    key: 'claude',
    name: 'Claude',
    logo: '/vendors/claude.svg',
    where: 'assistantClaudeWhereShort',
  },
  {
    key: 'chatgpt',
    name: 'ChatGPT',
    logo: '/vendors/chatgpt.svg',
    invertDark: true,
    where: 'assistantChatGptWhereShort',
  },
]

/**
 * One short line a step; the longer sentence behind its ⓘ. `copy` puts a copy
 * field under it: the server's address, or the sign-in's client id.
 */
type Step = {
  line: TranslationKey
  more?: TranslationKey
  copy?: 'address' | 'clientId'
}

const STEPS: Record<Vendor, Step[]> = {
  claude: [
    { line: 'assistantStepClaude1', more: 'assistantClaude1' },
    { line: 'assistantStepClaude2', copy: 'address' },
    // The sign-in's own client (docs/owner-assistant.md): its return addresses are
    // Claude's, so ChatGPT, which registers itself, is not given it
    {
      line: 'assistantStepClaudeClientId',
      more: 'assistantClaudeClientId',
      copy: 'clientId',
    },
    { line: 'assistantStepClaude3', more: 'assistantClaude3' },
    { line: 'assistantStepClaude4', more: 'assistantClaude4' },
  ],
  chatgpt: [
    { line: 'assistantStepChatGpt1', more: 'assistantChatGpt1' },
    { line: 'assistantStepChatGpt2', copy: 'address' },
    { line: 'assistantStepChatGpt3', more: 'assistantChatGpt3' },
    { line: 'assistantStepChatGpt4', more: 'assistantChatGpt4' },
  ],
}

export const TOPICS: TranslationKey[] = [
  'assistantTopicSales',
  'assistantTopicProfit',
  'assistantTopicExpenses',
  'assistantTopicStock',
  'assistantTopicStaff',
  'assistantTopicDrawer',
  'assistantTopicMenu',
  'assistantTopicSetup',
]

/** Example questions; the last two change something, so the assistant asks first. */
export const PROMPTS: { key: TranslationKey; write?: boolean }[] = [
  { key: 'assistantAsk1' },
  { key: 'assistantAsk2' },
  { key: 'assistantAsk3' },
  { key: 'assistantAsk4' },
  { key: 'assistantAsk5', write: true },
  { key: 'assistantAsk6', write: true },
  { key: 'assistantAsk7', write: true },
  { key: 'assistantAsk8' },
]

const SAFETY: { key: TranslationKey; icon: React.ElementType }[] = [
  { key: 'assistantSafeOwner', icon: ShieldCheck },
  { key: 'assistantSafeConfirm', icon: ListChecks },
  { key: 'assistantSafeChats', icon: Lock },
  { key: 'assistantSafeDisconnect', icon: Unplug },
]

const TROUBLE: { q: TranslationKey; a: TranslationKey }[] = [
  { q: 'assistantTroubleOwnerQ', a: 'assistantTroubleOwnerA' },
  { q: 'assistantTroubleReachQ', a: 'assistantTroubleReachA' },
  { q: 'assistantTroubleChatGptQ', a: 'assistantTroubleChatGptA' },
]

const VENDOR_KEY = 'ninja.assistant.vendor'

/** The app the owner picked last time, on this browser only. */
function rememberedVendor(): Vendor {
  try {
    return localStorage.getItem(VENDOR_KEY) === 'chatgpt' ? 'chatgpt' : 'claude'
  } catch {
    return 'claude'
  }
}

export function copy(value: string, message: string) {
  navigator.clipboard.writeText(value)
  toast.success(message)
}

/**
 * The owner's assistant: every business stack runs an MCP server at its API
 * host's /mcp. The owner adds it once as a custom connector in Claude or
 * ChatGPT, signs in against the business's own realm (Owner role only), and
 * asks. Nothing here talks to the server; this page is the how-to: pick the
 * app, follow its four steps, try a question. How it speaks and its ready
 * routines sit in their own tabs.
 */
export function AssistantPage() {
  const t = useT()

  return (
    <Main>
      <PageHeader title={t('assistantNav')} description={t('assistantDescription')} />

      <Tabs defaultValue='connect' className='gap-4'>
        <TabsList className='w-full sm:w-fit'>
          <TabsTrigger value='connect' className='px-4'>
            {t('assistantTabConnect')}
          </TabsTrigger>
          <TabsTrigger value='routines' className='px-4'>
            {t('assistantTabRoutines')}
          </TabsTrigger>
          <TabsTrigger value='personality' className='px-4'>
            {t('assistantPersonalityTitle')}
          </TabsTrigger>
        </TabsList>

        <TabsContent value='connect' className='space-y-4'>
          <ConnectSection />
        </TabsContent>

        {/* The server's prompts, one tap in Claude */}
        <TabsContent value='routines'>
          <RoutinesCard />
        </TabsContent>

        {/* How it speaks: the business's own name, tone, manner, language and notes */}
        <TabsContent value='personality'>
          <PersonalityCard />
        </TabsContent>
      </Tabs>
    </Main>
  )
}

function ConnectSection() {
  const t = useT()
  const url = mcpUrl(useApiOrigin())
  const name = useBrandName() || PLATFORM_NAME
  const [vendor, setVendor] = useState<Vendor>(rememberedVendor)
  const current = VENDORS.find((v) => v.key === vendor)!

  const pick = (next: Vendor) => {
    setVendor(next)
    try {
      localStorage.setItem(VENDOR_KEY, next)
    } catch {
      // A private window: the choice just isn't remembered
    }
  }

  return (
    <>
      {/* First the app, then only its steps */}
      <section className='bg-card overflow-hidden rounded-xl shadow-sm'>
        <div className='px-5 pt-5'>
          <h2 className='font-semibold tracking-tight'>{t('assistantPickApp')}</h2>
        </div>
        <div role='radiogroup' aria-label={t('assistantPickApp')} className='grid grid-cols-2 gap-3 p-5'>
          {VENDORS.map((v) => (
            <VendorTile
              key={v.key}
              vendor={v}
              where={t(v.where)}
              checked={vendor === v.key}
              onPick={() => pick(v.key)}
            />
          ))}
        </div>

        <div className='border-border/60 border-t px-5 py-5'>
          <div className='mb-5 flex items-center gap-1'>
            <h3 className='font-semibold tracking-tight'>{t('assistantStepsTitle', { app: current.name })}</h3>
            <InfoTip>{t('assistantAddressHint')}</InfoTip>
          </div>
          <Stepper
            key={vendor}
            steps={STEPS[vendor].map((step) => (
              <>
                <div className='flex items-center gap-1'>
                  <p>{t(step.line, { name })}</p>
                  {step.more && <InfoTip>{t(step.more, { name })}</InfoTip>}
                </div>
                {step.copy && (
                  <CopyField
                    value={step.copy === 'address' ? url : MCP_CLIENT_ID}
                    copied={t(step.copy === 'address' ? 'appsAddressCopied' : 'assistantClientIdCopied')}
                    large
                  />
                )}
              </>
            ))}
          />
        </div>

        {/* Claude Code: the same server, one command in a terminal */}
        {vendor === 'claude' && <ClaudeCode url={url} />}
      </section>

      <TryAsking />

      {/* Why an owner can hand it their numbers, and what to do when it won't connect */}
      <SettingsCard>
        <Folded icon={ShieldCheck} title={t('assistantSafeTitle')}>
          <ul className='space-y-3'>
            {SAFETY.map(({ key, icon: Icon }) => (
              <li key={key} className='flex items-center gap-3'>
                <span className='bg-muted grid size-8 shrink-0 place-items-center rounded-lg'>
                  <Icon className='text-muted-foreground size-4' />
                </span>
                <span className='min-w-0 flex-1'>{t(key)}</span>
              </li>
            ))}
          </ul>
        </Folded>
        <Folded icon={CircleHelp} title={t('assistantTroubleTitle')}>
          <dl className='space-y-4'>
            {TROUBLE.map(({ q, a }) => (
              <div key={q} className='space-y-1'>
                <dt className='font-medium'>{t(q)}</dt>
                <dd className='text-muted-foreground'>{t(a)}</dd>
              </div>
            ))}
          </dl>
        </Folded>
      </SettingsCard>
    </>
  )
}
