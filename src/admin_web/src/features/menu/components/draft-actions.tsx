import { Pencil, X } from 'lucide-react'
import { useT } from '@/lib/i18n'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'

/** Add / edit / discard, on one of the assistant's proposals. */
export function DraftActions({
  name,
  adding,
  disabled,
  onAdd,
  onEdit,
  onDiscard,
}: {
  name: string
  adding: boolean
  disabled: boolean
  onAdd: () => void
  onEdit: () => void
  onDiscard: () => void
}) {
  const t = useT()
  return (
    <>
      <Button type='button' size='sm' className='h-7' disabled={disabled} onClick={onAdd}>
        {adding && <Spinner className='size-3.5' />}
        {t('add')}
      </Button>
      <Button
        type='button'
        variant='ghost'
        size='icon'
        className='size-7'
        aria-label={`${t('edit')} ${name}`}
        disabled={disabled}
        onClick={onEdit}
      >
        <Pencil className='h-3.5 w-3.5' />
      </Button>
      <Button
        type='button'
        variant='ghost'
        size='icon'
        className='hover:text-destructive size-7'
        aria-label={`${t('discard')} ${name}`}
        disabled={disabled}
        onClick={onDiscard}
      >
        <X className='h-3.5 w-3.5' />
      </Button>
    </>
  )
}
