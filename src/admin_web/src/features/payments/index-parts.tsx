import { useT } from '@/lib/i18n'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Field } from '@/components/field'
import { type SecretEdit } from './form'

/**
 * A secret the server never shows again. Set: "Set ••••1234" with Replace
 * and Remove. Not set, or being replaced: a password field, never prefilled.
 */
export function SecretField({
  id,
  label,
  hintText,
  isSet,
  hint,
  edit,
  onChange,
  disabled,
}: {
  id: string
  label: string
  /** What it is for, under the field */
  hintText?: string
  isSet: boolean
  hint?: string | null
  edit: SecretEdit
  onChange: (edit: SecretEdit) => void
  disabled: boolean
}) {
  const t = useT()
  const typing = !isSet || edit.mode === 'replace'

  return (
    <Field label={label} htmlFor={typing ? id : undefined} hint={hintText}>
      {typing ? (
        <div className='flex gap-2'>
          <Input
            id={id}
            type='password'
            autoComplete='new-password'
            dir='ltr'
            disabled={disabled}
            value={edit.mode === 'replace' ? edit.value : ''}
            placeholder={isSet ? t('payReplacePlaceholder') : undefined}
            onChange={(e) => onChange({ mode: 'replace', value: e.target.value })}
          />
          {isSet && (
            <Button type='button' variant='ghost' onClick={() => onChange({ mode: 'keep' })}>
              {t('cancel')}
            </Button>
          )}
        </div>
      ) : edit.mode === 'remove' ? (
        <div className='flex items-center justify-between gap-2 rounded-md border border-dashed px-3 py-1.5 text-sm'>
          <span className='text-destructive'>{t('payWillRemove')}</span>
          <Button type='button' variant='ghost' size='sm' onClick={() => onChange({ mode: 'keep' })}>
            {t('cancel')}
          </Button>
        </div>
      ) : (
        <div className='flex items-center justify-between gap-2 rounded-md border px-3 py-1.5 text-sm'>
          <span className='flex items-center gap-2'>
            <Badge variant='secondary'>{t('paySecretSet')}</Badge>
            {hint && (
              <span dir='ltr' className='text-muted-foreground font-mono'>
                ••••{hint}
              </span>
            )}
          </span>
          <span className='flex gap-1'>
            <Button
              type='button'
              variant='outline'
              size='sm'
              disabled={disabled}
              onClick={() => onChange({ mode: 'replace', value: '' })}
            >
              {t('payReplace')}
            </Button>
            <Button
              type='button'
              variant='ghost'
              size='sm'
              className='text-destructive hover:text-destructive'
              disabled={disabled}
              onClick={() => onChange({ mode: 'remove' })}
            >
              {t('remove')}
            </Button>
          </span>
        </div>
      )}
    </Field>
  )
}
