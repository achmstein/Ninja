import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { type ExpenseView } from '@ninja/api/finance'
import { Input } from '@ninja/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@ninja/ui/select'
import { useLocalized, useT } from '@/lib/i18n'
import { toNumber } from '@/lib/money'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import { DatePicker } from '@/components/date-picker'
import { EntitySheet, SheetActions } from '@/components/entity-sheet'
import { Field, FieldGrid } from '@/components/field'
import { MoneyInput } from '@/components/unit-input'
import { FINANCE_SOURCE } from '../format'
import { categoriesQueryOptions } from '../queries'
import { useFinanceActions } from '../use-finance-actions'

/**
 * An expense keyed wrong, put right: the day, the amount, the category,
 * the vendor, the note. Who paid is not here (that is voided and keyed
 * again), and money the till paid keeps the drawer's day and amount.
 */
export function ExpenseEditSheet({ expense, onClose }: { expense: ExpenseView | null; onClose: () => void }) {
  const t = useT()
  return (
    <EntitySheet open={expense !== null} onOpenChange={(open) => !open && onClose()} title={t('editExpense')}>
      {expense && <EditForm key={String(expense.id)} expense={expense} onDone={onClose} />}
    </EntitySheet>
  )
}

function EditForm({ expense, onDone }: { expense: ExpenseView; onDone: () => void }) {
  const t = useT()
  const localized = useLocalized()
  const { correctExpense, isCorrecting } = useFinanceActions()
  const categories = useQuery(categoriesQueryOptions())
  const fromTill = toNumber(expense.source) === FINANCE_SOURCE.till

  const [date, setDate] = useState(expense.date)
  const [amount, setAmount] = useState(String(toNumber(expense.amount)))
  const [categoryId, setCategoryId] = useState(String(toNumber(expense.categoryId)))
  const [vendor, setVendor] = useState(expense.vendor ?? '')
  const [note, setNote] = useState(expense.note ?? '')

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await correctExpense(toNumber(expense.id), {
        date,
        categoryId: Number(categoryId),
        amount: parseFloat(amount),
        vendor: vendor.trim() || null,
        note: note.trim() || null,
      })
      onDone()
    } catch {
      // toasted by useFinanceActions
    }
  }

  return (
    <form onSubmit={submit} className='space-y-4'>
      <FieldGrid>
        <Field label={t('date')} htmlFor='expense-edit-date'>
          <DatePicker
            id='expense-edit-date'
            value={date}
            onChange={setDate}
            disabled={fromTill ? () => true : (d) => d > new Date()}
          />
        </Field>
        <Field label={t('amount')} htmlFor='expense-edit-amount'>
          <MoneyInput
            id='expense-edit-amount'
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            disabled={fromTill}
            required
          />
        </Field>
        <Field label={t('expenseCategory')}>
          <Select value={categoryId} onValueChange={setCategoryId}>
            <SelectTrigger className='h-9 w-full'>
              <SelectValue placeholder={t('pickCategory')} />
            </SelectTrigger>
            <SelectContent>
              {(categories.data ?? []).map((c) => (
                <SelectItem key={String(c.id)} value={String(toNumber(c.id))}>
                  {localized(c.name)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label={t('vendor')} htmlFor='expense-edit-vendor'>
          <Input id='expense-edit-vendor' value={vendor} onChange={(e) => setVendor(e.target.value)} />
        </Field>
        <Field label={t('note')} htmlFor='expense-edit-note' className='sm:col-span-2'>
          <Input id='expense-edit-note' value={note} onChange={(e) => setNote(e.target.value)} />
        </Field>
      </FieldGrid>
      <p className='text-muted-foreground text-xs'>{fromTill ? t('editExpenseTillHint') : t('editExpenseHint')}</p>
      <SheetActions>
        <Button type='button' variant='ghost' onClick={onDone}>
          {t('cancel')}
        </Button>
        <Button type='submit' disabled={isCorrecting || !(parseFloat(amount) > 0) || !categoryId}>
          {isCorrecting && <Spinner />}
          {t('save')}
        </Button>
      </SheetActions>
    </form>
  )
}
