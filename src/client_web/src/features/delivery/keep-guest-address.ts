import { useEffect, useRef } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { CustomerAddressView } from '@ninja/api/ordering'
import { useDeliveryStore } from '@/stores/delivery-store'
import { sameAddress } from './address-line'
import { addMyAddressMutation } from './api/mutations'
import { getMyAddressesQueryKey } from './api/queries'
import { addressBody, fromSaved } from './delivery'

/**
 * A door pinned before signing in becomes one of the account's. A guest's address lives on the device
 * only; once they are signed in (`saved` is their list, loaded) it is added to their addresses, or
 * matched to the one already there, and the order's address becomes that saved one. Tried once per
 * address: if the save fails the order still goes to the pinned door, as it would have.
 */
export function useKeepGuestAddress(signedIn: boolean, saved: CustomerAddressView[] | undefined) {
  const queryClient = useQueryClient()
  const address = useDeliveryStore((s) => s.address)
  const setAddress = useDeliveryStore((s) => s.setAddress)
  const add = useMutation(addMyAddressMutation())
  const { mutateAsync } = add
  const tried = useRef<string | null>(null)

  useEffect(() => {
    if (!signedIn || saved == null || address == null || address.id != null) return
    const key = `${address.latitude},${address.longitude},${address.address}`
    if (tried.current === key) return
    tried.current = key
    const already = saved.map(fromSaved).find((s) => sameAddress(address, { ...s, id: undefined }))
    if (already) {
      setAddress(already)
      return
    }
    void mutateAsync({ body: addressBody(address) }).then(
      (kept) => {
        // Only if the order is still going to that door
        const now = useDeliveryStore.getState().address
        if (now && now.id == null && sameAddress(now, address)) setAddress(fromSaved(kept))
        void queryClient.invalidateQueries({ queryKey: getMyAddressesQueryKey() })
      },
      () => {
        // Not kept: the order still carries the pinned door
      }
    )
  }, [signedIn, saved, address, setAddress, mutateAsync, queryClient])
}
