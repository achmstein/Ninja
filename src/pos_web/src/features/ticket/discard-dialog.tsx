import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { Button } from '@ninja/ui/button'
import { useT } from '@/lib/i18n'
import { toast } from '@/lib/toast'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { discardTicketMutation } from './api/mutations'
import { getOpenTicketsQueryKey, getTicketQueryKey } from './api/queries'

type DiscardTicketDialogProps = {
  ticketId: number
  open: boolean
  onOpenChange: (open: boolean) => void
}

/**
 * Throws away an open ticket nothing ever landed on — opened for the wrong
 * table, or for a walk-in who changed their mind at the counter. Unlike a
 * void there is no reason to type and no owner to fetch: the server deletes
 * the row (it refuses once a line exists) and the floor forgets the tile.
 */
export function DiscardTicketDialog({ ticketId, open, onOpenChange }: DiscardTicketDialogProps) {
  const t = useT()
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const discard = useMutation({
    ...discardTicketMutation(),
    onSuccess: () => {
      onOpenChange(false)
      navigate({ to: '/' })
      // Dropped rather than invalidated: the ticket is gone, so a refetch
      // could only come back 404
      queryClient.removeQueries({
        queryKey: getTicketQueryKey({
          path: { id: ticketId },
        }),
      })
      queryClient.invalidateQueries({ queryKey: getOpenTicketsQueryKey() })
      toast.success(t('ticketDiscarded'))
    },
  })

  const doDiscard = () =>
    discard.mutate({
      // A retry on business Wi-Fi must not become a second command
      headers: { 'x-requestid': crypto.randomUUID() },
      path: { id: ticketId },
    })

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='gap-4'>
        <DialogHeader>
          <DialogTitle className='type-title'>{t('discardTicketTitle')}</DialogTitle>
        </DialogHeader>

        <DialogFooter className='gap-2'>
          <Button variant='outline' size='lg' className='h-12' onClick={() => onOpenChange(false)}>
            {t('cancel')}
          </Button>
          <Button variant='destructive' size='lg' className='h-12' disabled={discard.isPending} onClick={doDiscard}>
            {t('confirmDiscard')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
