import { escapeHtml, openPrintWindow } from '@/lib/print'
import type { Bill, ClinicSettings, Prescription } from '@/types/models'

export function printPrescription(rx: Prescription, settings: ClinicSettings) {
  const rows = rx.items
    .map(
      (i) => `<tr>
        <td>${escapeHtml(i.name)}</td>
        <td>${escapeHtml(i.dosage || '—')}</td>
        <td>${escapeHtml(i.frequency || '—')}</td>
        <td>${escapeHtml(i.duration || '—')}</td>
        <td>${i.beforeFood === 'before' ? 'Before food' : i.beforeFood === 'after' ? 'After food' : '—'}</td>
        <td>${i.quantity ?? ''}</td>
      </tr>`,
    )
    .join('')

  const html = `
    <h1>${escapeHtml(settings.name)}</h1>
    <p class="muted">${escapeHtml(settings.doctorName)} · ${escapeHtml(settings.location)}</p>
    <h2>Prescription ${escapeHtml(rx.number)}</h2>
    <div class="row"><span>Patient</span><span>${escapeHtml(rx.patientName)}</span></div>
    ${rx.phone ? `<div class="row"><span>Phone</span><span>${escapeHtml(rx.phone)}</span></div>` : ''}
    <table>
      <thead><tr><th>Medicine</th><th>Dosage</th><th>Frequency</th><th>Duration</th><th>Food</th><th>Qty</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
    ${rx.advice ? `<h2>Advice</h2><p>${escapeHtml(rx.advice)}</p>` : ''}
    ${rx.followUpDate ? `<p class="muted">Follow-up: ${escapeHtml(rx.followUpDate)}</p>` : ''}
    <div style="margin-top:48px;text-align:right">
      <p class="muted">Signature</p>
      <p style="font-weight:600">${escapeHtml(settings.doctorName)}</p>
    </div>`

  openPrintWindow(`Prescription ${rx.number}`, html)
}

export function printReceipt(bill: Bill, settings: ClinicSettings) {
  const rows = bill.items
    .map(
      (i) =>
        `<tr><td>${escapeHtml(i.name)}</td><td>${i.qty}</td><td>₹${i.price}</td><td>₹${i.qty * i.price}</td></tr>`,
    )
    .join('')

  const html = `
    <h1>${escapeHtml(settings.name)}</h1>
    <p class="muted">${escapeHtml(settings.location)}${settings.phone ? ' · ' + escapeHtml(settings.phone) : ''}</p>
    <h2>Receipt ${escapeHtml(bill.number)}</h2>
    <div class="row"><span>Customer</span><span>${escapeHtml(bill.customerName)}</span></div>
    ${bill.phone ? `<div class="row"><span>Phone</span><span>${escapeHtml(bill.phone)}</span></div>` : ''}
    <table>
      <thead><tr><th>Item</th><th>Qty</th><th>Price</th><th>Amount</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
    <div class="totals">
      <div class="row"><span>Subtotal</span><span>₹${bill.subtotal}</span></div>
      <div class="row"><span>Discount</span><span>₹${bill.discount}</span></div>
      <div class="row"><span>Tax (${bill.taxPercent}%)</span><span>₹${bill.tax}</span></div>
      <div class="row total"><span>Total</span><span>₹${bill.total}</span></div>
      <div class="row"><span>Paid</span><span>₹${bill.paid}</span></div>
      <div class="row"><span>Balance</span><span>₹${bill.balance}</span></div>
    </div>
    <p class="muted" style="margin-top:24px">Thank you. Get well soon.</p>`

  openPrintWindow(`Receipt ${bill.number}`, html)
}
