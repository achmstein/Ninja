import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Trash2 } from 'lucide-react'
import { useT } from '@/lib/i18n'
import { refusalOf } from '@/lib/refusal'
import { toast } from '@/lib/toast'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { deleteCourierProviderMutation } from './api/mutations'
import { getCourierProvidersQueryKey } from './api/queries'

/**
 * A company listed by mistake is removed. Offered only while it has carried
 * no delivery and nothing was settled with it; after that it is switched off
 * instead, so its deliveries keep their company.
 */
export function RemoveCourier({
  providerId,
  name,
  onRemoved,
}: {
  providerId: number
  name: string
  onRemoved: () => void
}) {
  const t = useT()
  const queryClient = useQueryClient()
  const [asking, setAsking] = useState(false)
  const remove = useMutation({
    ...deleteCourierProviderMutation(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: getCourierProvidersQueryKey() })
      toast.success(t('courierCompanyRemoved'))
      onRemoved()
    },
    onError: (error) => toast.error(refusalOf(error) ?? t('somethingWentWrong')),
  })
  return (
    <div className='px-4 pb-6'>
      <Button
        variant='ghost'
        size='sm'
        className='text-destructive hover:text-destructive'
        disabled={remove.isPending}
        onClick={() => setAsking(true)}
      >
        <Trash2 />
        {t('removeCourierCompany')}
      </Button>
      <ConfirmDialog
        open={asking}
        onOpenChange={setAsking}
        destructive
        title={t('removeCourierCompanyQuestion', { name })}
        desc={t('removeCourierCompanyConsequence')}
        confirmText={t('removeCourierCompany')}
        handleConfirm={() => {
          remove.mutate({ path: { providerId } })
          setAsking(false)
        }}
      />
    </div>
  )
}
