import { z } from 'zod'

/**
 * A payment the business made for its plan, as the console types it: an amount above nothing, the
 * three letters of its currency, the day it pays up to, and optionally the bank's reference and a note
 */
export const recordPaymentSchema = z.object({
  amount: z
    .string()
    .transform((s) => Number(s.trim().replace(',', '.')))
    .pipe(z.number().positive()),
  currency: z
    .string()
    .regex(/^[A-Za-z]{3}$/)
    .transform((s) => s.toUpperCase()),
  periodEnd: z.string().min(1),
  reference: z.string().transform((s) => s.trim() || undefined),
  note: z.string().transform((s) => s.trim() || undefined),
})

export type RecordPaymentInput = z.input<typeof recordPaymentSchema>
export type RecordPayment = z.output<typeof recordPaymentSchema>
