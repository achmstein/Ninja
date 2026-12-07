import { create } from 'zustand'

/** Whether the address sheet the order uses is open: the order's address row opens it, to choose one or pin a new one */
export const useAddressSheet = create<{ open: boolean; setOpen: (open: boolean) => void }>((set) => ({
  open: false,
  setOpen: (open) => set({ open }),
}))

/** Opens the addresses from outside the row: the order's button, pressed with no address chosen */
export const chooseAddress = () => useAddressSheet.getState().setOpen(true)
