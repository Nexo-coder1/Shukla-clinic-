import { serverTimestamp, todayStr, withTransaction } from '@/lib/firestore'
import { logAudit } from './audit'
import type { BillItem, BillStatus } from '@/types/models'

export interface BillInput {
  patientId?: string
  customerName: string
  phone?: string
  items: BillItem[]
  discount: number
  taxPercent: number
}

export function computeTotals(items: BillItem[], discount: number, taxPercent: number) {
  const subtotal = items.reduce((sum, i) => sum + Number(i.qty) * Number(i.price), 0)
  const taxable = Math.max(0, subtotal - (Number(discount) || 0))
  const tax = Math.round(taxable * ((Number(taxPercent) || 0) / 100) * 100) / 100
  const total = Math.round((taxable + tax) * 100) / 100
  return { subtotal, tax, total }
}

function ledgerIdFor(phone: string | undefined, name: string) {
  const digits = (phone ?? '').replace(/\D/g, '')
  if (digits) return `ledger_${digits}`
  return `ledger_${name.trim().toLowerCase().replace(/\s+/g, '_')}`
}

/** Creates a bill with an auto number and updates the customer ledger atomically. */
export async function createBill(input: BillInput): Promise<{ id: string; number: string; total: number }> {
  const year = new Date().getFullYear()
  const counterId = `bill_${year}`
  const billId = crypto.randomUUID()
  const ledgerId = ledgerIdFor(input.phone, input.customerName)
  const entryId = crypto.randomUUID()
  const { subtotal, tax, total } = computeTotals(input.items, input.discount, input.taxPercent)

  const number = await withTransaction(async (tx) => {
    const counter = await tx.get<{ value?: number }>('counters', counterId)
    const ledger = await tx.get<{ totalBilled: number; totalPaid: number; balance: number }>(
      'customerLedgers',
      ledgerId,
    )
    const next = Number(counter?.value ?? 0) + 1
    tx.set('counters', counterId, { value: next, updatedAt: serverTimestamp() }, { merge: true })
    const billNumber = `BILL-${year}-${String(next).padStart(4, '0')}`

    tx.set('bills', billId, {
      number: billNumber,
      patientId: input.patientId ?? null,
      customerName: input.customerName.trim(),
      phone: input.phone ?? '',
      items: input.items,
      subtotal,
      discount: Number(input.discount) || 0,
      taxPercent: Number(input.taxPercent) || 0,
      tax,
      total,
      paid: 0,
      balance: total,
      status: 'unpaid',
      date: todayStr(),
      createdAt: serverTimestamp(),
    })

    const prev = ledger ?? { totalBilled: 0, totalPaid: 0, balance: 0 }
    tx.set(
      'customerLedgers',
      ledgerId,
      {
        name: input.customerName.trim(),
        phone: input.phone ?? '',
        totalBilled: Number(prev.totalBilled) + total,
        totalPaid: Number(prev.totalPaid),
        balance: Number(prev.balance) + total,
        updatedAt: serverTimestamp(),
      },
      { merge: true },
    )
    tx.set('ledgerEntries', entryId, {
      ledgerId,
      billId,
      type: 'bill',
      amount: total,
      note: billNumber,
      createdAt: serverTimestamp(),
    })
    return billNumber
  })

  await logAudit('create', 'bills', billId, number)
  return { id: billId, number, total }
}

export interface PaymentInput {
  billId: string
  amount: number
  method: 'cash' | 'upi'
  reference?: string
}

/** Append-only payment: never overwrites prior payments, recalculates balance. */
export async function recordPayment(input: PaymentInput): Promise<void> {
  const paymentId = crypto.randomUUID()
  const entryId = crypto.randomUUID()

  const info = await withTransaction(async (tx) => {
    const bill = await tx.get<{
      number: string
      customerName: string
      phone?: string
      total: number
      paid: number
      balance: number
    }>('bills', input.billId)
    if (!bill) throw new Error('Bill not found')
    const amount = Number(input.amount)
    if (!amount || amount <= 0) throw new Error('Payment amount must be greater than zero')
    if (amount > Number(bill.balance) + 0.001) throw new Error('Payment exceeds outstanding balance')

    const paid = Number(bill.paid) + amount
    const balance = Math.round((Number(bill.total) - paid) * 100) / 100
    const status: BillStatus = balance <= 0.001 ? 'paid' : paid > 0 ? 'partial' : 'unpaid'

    const ledgerId = ledgerIdFor(bill.phone, bill.customerName)
    const ledger = await tx.get<{ totalPaid: number; balance: number }>('customerLedgers', ledgerId)

    tx.update('bills', input.billId, { paid, balance: Math.max(0, balance), status, updatedAt: serverTimestamp() })
    tx.set('payments', paymentId, {
      billId: input.billId,
      billNumber: bill.number,
      customerName: bill.customerName,
      amount,
      method: input.method,
      reference: input.reference ?? '',
      createdAt: serverTimestamp(),
    })
    if (ledger) {
      tx.update('customerLedgers', ledgerId, {
        totalPaid: Number(ledger.totalPaid) + amount,
        balance: Math.max(0, Number(ledger.balance) - amount),
        updatedAt: serverTimestamp(),
      })
    }
    tx.set('ledgerEntries', entryId, {
      ledgerId,
      billId: input.billId,
      type: 'payment',
      amount,
      note: bill.number,
      createdAt: serverTimestamp(),
    })
    return { billNumber: bill.number, status }
  })

  await logAudit('payment', 'bills', input.billId, `${input.amount} ${input.method} ${info.status}`)
}
