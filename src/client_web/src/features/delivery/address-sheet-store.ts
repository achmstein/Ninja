import { create } from 'zustand'

/** Whether the address sheet the order uses is open: the order's "Where to?" page opens it for a new address */
export const useAddressSheet = create<{ open: boolean; setOpen: (open: boolean) => void }>((set) => ({
  open: false,
  setOpen: (open) => set({ open }),
}))
