import { TriangleAlert } from 'lucide-react'
import { contrastIssues, MIN_CONTRAST, type BrandThemeInput, type ContrastIssue } from '@ninja/web-core/brand-theme'
import type { TranslateParams } from '@ninja/web-core/i18n'
import { Alert, AlertDescription, AlertTitle } from './alert'

/** The words the notice needs from the app's dictionary */
export type ContrastKey = 'contrastLow' | 'contrastOnPage' | 'contrastOnPrimary' | 'contrastOnAccent' | 'light' | 'dark'

const PAIR_LABEL: Record<ContrastIssue['pair'], ContrastKey> = {
  foreground: 'contrastOnPage',
  primary: 'contrastOnPrimary',
  secondary: 'contrastOnAccent',
}

/** Which text-on-fill pairs the seeds leave hard to read, in which scheme; nothing when every pair passes. */
export function ContrastNotice({
  input,
  t,
}: {
  input: BrandThemeInput
  /** The app's translate (its useT()) */
  t: (key: ContrastKey, params?: TranslateParams) => string
}) {
  const issues = contrastIssues(input)
  if (issues.length === 0) return null
  return (
    <Alert>
      <TriangleAlert />
      <AlertTitle>{t('contrastLow', { min: MIN_CONTRAST })}</AlertTitle>
      <AlertDescription>
        <ul>
          {issues.map((issue) => (
            <li key={`${issue.scheme}-${issue.pair}`}>
              {t(PAIR_LABEL[issue.pair])} · {t(issue.scheme)} · {issue.ratio}:1
            </li>
          ))}
        </ul>
      </AlertDescription>
    </Alert>
  )
}
