/** Opens a new window with printable HTML and triggers the print dialog. */
export function openPrintWindow(title: string, innerHtml: string) {
  const win = window.open('', '_blank', 'width=800,height=900')
  if (!win) return
  win.document.write(`<!doctype html><html><head><title>${title}</title>
  <meta charset="utf-8" />
  <style>
    *{box-sizing:border-box}
    body{font-family:Inter,system-ui,sans-serif;color:#0A1F44;padding:24px;max-width:720px;margin:0 auto}
    h1{font-size:20px;margin:0 0 4px}
    h2{font-size:14px;margin:24px 0 8px;border-bottom:1px solid #c5ddf5;padding-bottom:4px}
    .muted{color:#47648c;font-size:12px}
    .row{display:flex;justify-content:space-between;font-size:14px;padding:4px 0}
    table{width:100%;border-collapse:collapse;font-size:13px;margin-top:8px}
    th,td{text-align:left;padding:6px;border-bottom:1px solid #e2eaf3}
    th{color:#47648c;font-weight:600}
    .totals{margin-top:12px;border-top:1px solid #c5ddf5;padding-top:8px}
    .total{font-weight:700;font-size:16px}
    @media print{body{padding:0}}
  </style></head><body>${innerHtml}</body></html>`)
  win.document.close()
  win.focus()
  setTimeout(() => win.print(), 350)
}

export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] ?? c))
}
