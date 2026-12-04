import { useQuery } from '@tanstack/react-query'
import { createPortal } from 'react-dom'
import type { TicketDetail } from '@ninja/api/sales/types.gen'
import { byPerson } from '@ninja/web-core/by-person'
import { useBranchStore } from '@/stores/branch-store'
import { useBrand, useBrandName } from '@/lib/brand'
import { useLocale, useLocalized, useT } from '@/lib/i18n/index'
import { useMoney, toNumber } from '@/lib/money'
import { showPhone } from '@/lib/phone'
import { useTakenByText } from '@/features/branch/public'
import { tenderLabelKey } from '@/features/ticket/public'
import { getBranchesOptions } from './api/queries'

export type ReceiptPayment = {
  tender: string
  amount: number
}

type ReceiptSheetProps = {
  ticket: TicketDetail
  // Right after settling, the refetched ticket may not have landed yet;
  // the settle dialog passes what it knows so Print works immediately.
  paymentsOverride?: ReceiptPayment[]
  receiptNumberOverride?: number
  /**
   * A sale taken while the server was out of reach has no receipt number
   * yet: it prints the till's provisional one (P-0001) and says so
   */
  provisionalNumber?: string
  /**
   * The bill before it is paid, for the customer to look over and choose
   * how to pay: headed as a bill that is not a receipt, with the ticket's
   * number, and what is left to pay when part of it already is
   */
  unpaid?: boolean
}

const row = { display: 'flex', justifyContent: 'space-between', gap: 8 } as const

const percent = (rate: number | string | undefined) => Math.round(toNumber(rate) * 10000) / 100

/**
 * The 80mm printable receipt. Portaled to <body> and hidden on screen; the
 * print stylesheet in styles/index.css hides everything else and paints
 * only this (see `.receipt-sheet`). Localized to the active UI language.
 * The money block is the frozen bill: subtotal, service, VAT (shown out of
 * an inclusive price, or added on top), total — then what was paid and any
 * credit notes issued since.
 */
export function ReceiptSheet({
  ticket,
  paymentsOverride,
  receiptNumberOverride,
  provisionalNumber,
  unpaid = false,
}: ReceiptSheetProps) {
  const t = useT()
  const localized = useLocalized()
  const locale = useLocale()
  const money = useMoney()
  const brand = useBrand()
  const brandName = useBrandName()

  // Whose receipt: the active branch, off the same list the switcher uses
  const branchId = useBranchStore((s) => s.branchId)
  const { data: branches = [] } = useQuery(getBranchesOptions())
  const branch = branches.find((b) => Number(b.id) === branchId)
  const footer = localized(branch?.receiptFooter)?.trim()
  const takenBy = useTakenByText()(ticket.takenBy, ticket.takenAtBranchId)

  const payments: ReceiptPayment[] =
    paymentsOverride ??
    (ticket.payments ?? []).map((p) => ({
      tender: p.tender ?? '',
      amount: toNumber(p.amount),
    }))

  const total = toNumber(ticket.total)
  const subtotal = toNumber(ticket.subtotal)
  const service = toNumber(ticket.serviceCharge)
  const vat = toNumber(ticket.vat)
  const discount = toNumber(ticket.discount)
  const hasBreakdown = discount > 0 || service > 0 || vat > 0
  const paid = payments.reduce((sum, p) => sum + p.amount, 0)
  const change = Math.max(0, paid - total)
  const receiptNumber = receiptNumberOverride ?? ticket.receiptNumber
  const date = ticket.settledAt ? new Date(ticket.settledAt) : new Date()
  const refunds = ticket.refunds ?? []
  // Whose it is, said once: one person under the head, several as headings over their own lines
  const people = byPerson(ticket.lines ?? [])

  const tenderLabel = (tender: string) => {
    const key = tenderLabelKey[tender]
    return key ? t(key) : tender
  }

  return createPortal(
    <div className='receipt-sheet'>
      <div style={{ textAlign: 'center', marginBottom: '4mm' }}>
        {/* The English wordmark (paper is white), the mark without one, the name without either */}
        {(brand?.wordmarks.en?.url ?? brand?.logoUrl) ? (
          <img
            src={brand?.wordmarks.en?.url ?? brand?.logoUrl ?? undefined}
            alt=''
            style={{ width: '36mm', height: 'auto', margin: '0 auto 2mm', display: 'block' }}
          />
        ) : (
          <div style={{ fontSize: 18, fontWeight: 700, marginBottom: '2mm' }}>{brandName}</div>
        )}
        {branch && (
          <div style={{ fontSize: 11, marginBottom: '1.5mm' }}>
            <div style={{ fontSize: 12, fontWeight: 600 }}>{localized(branch.name)}</div>
            {localized(branch.address) && <div>{localized(branch.address)}</div>}
            {branch.phone && <div dir='ltr'>{showPhone(branch.phone)}</div>}
            {branch.taxNumber && <div>{t('taxNumber', { number: branch.taxNumber })}</div>}
          </div>
        )}
        {unpaid && (
          <>
            <div style={{ fontSize: 13, fontWeight: 600 }}>{t('billNotPaid')}</div>
            <div style={{ fontSize: 11 }}>{t('ticketNumber', { id: toNumber(ticket.id) })}</div>
          </>
        )}
        {provisionalNumber ? (
          <>
            <div style={{ fontSize: 13, fontWeight: 600 }}>{t('receiptNumber', { number: provisionalNumber })}</div>
            <div style={{ fontSize: 10 }}>{t('offlineReceiptNote')}</div>
          </>
        ) : (
          receiptNumber != null && (
            <div style={{ fontSize: 13, fontWeight: 600 }}>
              {t('receiptNumber', { number: toNumber(receiptNumber) })}
            </div>
          )
        )}
        <div style={{ fontSize: 11 }}>
          {t('receiptDate')}:{' '}
          {new Intl.DateTimeFormat(locale, {
            dateStyle: 'short',
            timeStyle: 'short',
          }).format(date)}
        </div>
        {localized(ticket.locationName) && <div style={{ fontSize: 11 }}>{localized(ticket.locationName)}</div>}
        {takenBy && <div style={{ fontSize: 11 }}>{takenBy}</div>}
        {people.single && (
          <div style={{ fontSize: 12, fontWeight: 600 }}>{t('receiptFor', { name: people.single })}</div>
        )}
      </div>

      <div style={{ borderTop: '1px dashed #000', margin: '2mm 0' }} />

      {(people.groups ?? [{ name: null, lines: ticket.lines ?? [], total: 0 }]).map((group, g) => (
        <div key={g} style={{ marginTop: people.groups && g > 0 ? '2.5mm' : 0 }}>
          {people.groups && (
            <div
              style={{ ...row, fontSize: 12, fontWeight: 700, borderBottom: '1px solid #000', marginBottom: '1.5mm' }}
            >
              <span>{group.name ?? t('receiptShared')}</span>
              <span style={{ whiteSpace: 'nowrap' }}>{money(group.total)}</span>
            </div>
          )}
          {group.lines.map((line) => (
            <div key={String(line.id)} style={{ marginBottom: '1.5mm' }}>
              <div style={row}>
                <span>{localized(line.description)}</span>
                <span style={{ whiteSpace: 'nowrap' }}>{money(line.total)}</span>
              </div>
              <div style={{ fontSize: 10, color: '#000' }}>
                {toNumber(line.qty)} × {money(line.unitPrice)}
                {toNumber(line.discount) > 0 && ` − ${money(line.discount)} (${t('discount')})`}
              </div>
              {localized(line.details) && <div style={{ fontSize: 10 }}>{localized(line.details)}</div>}
            </div>
          ))}
        </div>
      ))}

      <div style={{ borderTop: '1px dashed #000', margin: '2mm 0' }} />

      {hasBreakdown && (
        <div style={{ fontSize: 11 }}>
          <div style={row}>
            <span>{t('subtotal')}</span>
            <span>{money(subtotal)}</span>
          </div>
          {discount > 0 && (
            <div style={row}>
              <span>{t('discount')}</span>
              <span>−{money(discount)}</span>
            </div>
          )}
          {service > 0 && (
            <div style={row}>
              <span>{t('serviceCharge', { rate: percent(ticket.serviceChargeRate) })}</span>
              <span>{money(service)}</span>
            </div>
          )}
          {vat > 0 && !ticket.vatIncluded && (
            <div style={row}>
              <span>{t('vat', { rate: percent(ticket.vatRate) })}</span>
              <span>{money(vat)}</span>
            </div>
          )}
        </div>
      )}

      <div style={{ ...row, fontSize: 15, fontWeight: 700 }}>
        <span>{t('total')}</span>
        <span>{money(total)}</span>
      </div>

      {vat > 0 && ticket.vatIncluded && (
        <div style={{ ...row, fontSize: 10 }}>
          <span>{t('vatIncluded', { rate: percent(ticket.vatRate) })}</span>
          <span>{money(vat)}</span>
        </div>
      )}

      {payments.map((payment, index) => (
        <div key={index} style={row}>
          <span>{tenderLabel(payment.tender)}</span>
          <span>{money(payment.amount)}</span>
        </div>
      ))}
      {change > 0 && (
        <div style={{ ...row, fontWeight: 600 }}>
          <span>{t('changeDue')}</span>
          <span>{money(change)}</span>
        </div>
      )}
      {unpaid && paid > 0 && paid < total && (
        <div style={{ ...row, fontWeight: 600 }}>
          <span>{t('remaining')}</span>
          <span>{money(total - paid)}</span>
        </div>
      )}

      {refunds.length > 0 && (
        <>
          <div style={{ borderTop: '1px dashed #000', margin: '2mm 0' }} />
          {refunds.map((refund) => (
            <div key={String(refund.id)} style={{ marginBottom: '1mm' }}>
              <div style={row}>
                <span>{t('creditNote', { number: toNumber(refund.number) })}</span>
                <span>−{money(refund.amount)}</span>
              </div>
              <div style={{ fontSize: 10 }}>{refund.reason}</div>
            </div>
          ))}
          <div style={{ ...row, fontWeight: 600 }}>
            <span>{t('refundedSoFar')}</span>
            <span>−{money(ticket.refundedTotal)}</span>
          </div>
        </>
      )}

      <div style={{ textAlign: 'center', marginTop: '4mm', fontSize: 12 }}>{footer || t('receiptThanks')}</div>
    </div>,
    document.body
  )
}
