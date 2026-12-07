import { create } from 'zustand'

/**
 * The dock's sheets, one of each for the app. `open`: the bill, the table or the room, out of the
 * dock's row; the row opens it, and so can anything else that stands for the same place (the Book
 * tab's "you're in" card). `payTicket`: the bill being paid from the phone, the pay sheet open on it;
 * the row's Pay and the held dock's shortcut both open that one.
 */
export const useDockSheet = create<{
  open: boolean
  setOpen: (open: boolean) => void
  payTicket: number | null
  pay: (ticketId: number | null) => void
}>((set) => ({
  open: false,
  setOpen: (open) => set({ open }),
  payTicket: null,
  pay: (ticketId) => set({ payTicket: ticketId }),
}))
