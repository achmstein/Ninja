import { z } from 'zod'
import { createFileRoute } from '@tanstack/react-router'
import { Customers } from '@/features/customers'
import { customerSorts } from '@/features/customers/sort'

const customersSearchSchema = z.object({
  q: z.string().optional(),
  // Owing (tab balance > 0), loyalty members, or the accounts switched
  // off; nothing = the directory of accounts in use. A view no longer
  // offered (an old link to the guests) is the whole list
  filter: z.enum(['owing', 'members', 'off']).optional().catch(undefined),
  // What the list is sorted by; nothing = what the view is about
  sort: z.enum(customerSorts).optional(),
  // The customer whose page is open (identity id)
  customer: z.string().optional(),
})

export const Route = createFileRoute('/_authenticated/customers/')({
  validateSearch: customersSearchSchema,
  component: Customers,
})
