import { create } from 'zustand'

/**
 * Whether the address sheet the order uses is open: the delivery choice opens it, and so does the
 * order's own button when the next step is choosing where it is brought.
 */
export const useAddressSheet = create<{ open: boolean; setOpen: (open: boolean) => void }>((set) => ({
  open: false,
  setOpen: (open) => set({ open }),
}))

export const openAddressSheet = () => useAddressSheet.getState().setOpen(true)
