import { useQuery } from '@tanstack/react-query'
import { customersService } from '../services/customers-service'
import type { CustomerParams } from '../types'

export const customersKeys = {
  all: ['customers'] as const,
  lists: () => [...customersKeys.all, 'list'] as const,
  list: (params: CustomerParams) => [...customersKeys.lists(), params] as const,
  detail: (id: string) => [...customersKeys.all, 'detail', id] as const,
  count: (params: Pick<CustomerParams, 'search' | 'excludeRole' | 'enabled'>) =>
    [...customersKeys.all, 'count', params] as const,
  everyone: (offView: unknown, query: unknown) => [...customersKeys.lists(), 'everyone', offView, query] as const,
  orderSummaries: () => [...customersKeys.all, 'order-summaries'] as const,
  oldBalances: (search: string) => [...customersKeys.all, 'old-balances', search] as const,
  merge: (search: string) => [...customersKeys.all, 'merge', search] as const,
}

export function useCustomer(userId: string) {
  return useQuery({
    queryKey: customersKeys.detail(userId),
    queryFn: () => customersService.getCustomer(userId),
    enabled: !!userId,
  })
}

export function useCustomerCount(params: Pick<CustomerParams, 'search' | 'excludeRole' | 'enabled'>) {
  return useQuery({
    queryKey: customersKeys.count(params),
    queryFn: () => customersService.getCustomerCount(params),
  })
}
