import { apiClient } from '@/lib/api-client'

// Notification.API emits no OpenAPI document, so this thin handwritten client
// mirrors its service-request endpoints (same shape admin_web uses). The
// shared apiClient sends the bearer token, api-version and X-Branch-Id, so the
// branch's pending requests come back scoped to the till's current branch.

export const REQUEST_CALL_WAITER = 1
export const REQUEST_CONTROLLER_CHANGE = 2
export const REQUEST_RECEIPT_TO_PAY = 3
/** Switch the stay to another rate option; the option's code travels in optionCode */
export const REQUEST_CHANGE_OPTION = 6
/** The customer is here: for an order to collect (orderId, no place) or at the place they held */
export const REQUEST_ARRIVED = 7

export const REQUEST_STATUS_ACKNOWLEDGED = 2

export type ServiceRequest = {
  id: number
  userName: string
  /** The Spaces place; 'Room', 'Table' or 'Station' */
  placeId?: number | null
  placeKind?: string | null
  placeName?: { en?: string | null; ar?: string | null } | null
  /** The rate option a ChangeOption request asks for */
  optionCode?: string | null
  /** The order an Arrived request is for, collected from the counter */
  orderId?: number | null
  requestType: number
  status: number
  createdAt: string
}

export const serviceRequestsService = {
  async pending(): Promise<ServiceRequest[]> {
    const response = await apiClient.get<ServiceRequest[]>('/api/notifications/service-requests/pending')
    return response.data
  },

  async acknowledge(id: number): Promise<ServiceRequest> {
    const response = await apiClient.put<ServiceRequest>(`/api/notifications/service-requests/${id}/acknowledge`)
    return response.data
  },

  async complete(id: number): Promise<ServiceRequest> {
    const response = await apiClient.put<ServiceRequest>(`/api/notifications/service-requests/${id}/complete`)
    return response.data
  },

  /** Undo a Done tapped by mistake: back on the list */
  async reopen(id: number): Promise<ServiceRequest> {
    const response = await apiClient.put<ServiceRequest>(`/api/notifications/service-requests/${id}/reopen`)
    return response.data
  },
}
