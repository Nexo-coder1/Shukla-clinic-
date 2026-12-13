import interLatin from '@fontsource-variable/inter/files/inter-latin-wght-normal.woff2?url'
import interLatinExt from '@fontsource-variable/inter/files/inter-latin-ext-wght-normal.woff2?url'
import notoDevanagari from '@fontsource-variable/noto-sans-devanagari/files/noto-sans-devanagari-devanagari-wght-normal.woff2?url'

/**
 * Opens a new window with printable HTML and triggers the print dialog.
 * Printed documents are always light-themed, even if the app is in dark or
 * reading mode, and use the same self-hosted fonts as the app.
 */
export function openPrintWindow(title: string, innerHtml: string) {
  const win = window.open('', '_blank', 'width=800,height=900')
  if (!win) return
  win.document.write(`<!doctype html><html lang="en"><head><title>${title}</title>
  <meta charset="utf-8" />
  <style>
    @font-face {
      font-family: 'Inter Variable';
      font-style: normal;
      font-weight: 100 900;
      font-display: swap;
      src: url('${interLatin}') format('woff2-variations');
      unicode-range: U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD;
    }
    @font-face {
      font-family: 'Inter Variable';
      font-style: normal;
      font-weight: 100 900;
      font-display: swap;
      src: url('${interLatinExt}') format('woff2-variations');
      unicode-range: U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C4,U+2113,U+2C60-2C7F,U+A720-A7FF;
    }
    @font-face {
      font-family: 'Noto Sans Devanagari Variable';
      font-style: normal;
      font-weight: 100 900;
      font-display: swap;
      src: url('${notoDevanagari}') format('woff2-variations');
      unicode-range: U+0900-097F,U+1CD0-1CF4,U+1CF7-1CF9,U+200C-200D,U+20A8,U+20B9,U+20F0,U+25CC,U+A830-A839,U+A8E0-A8FF,U+11B00-11B0A;
    }
    *{box-sizing:border-box}
    body{
      font-family:'Inter Variable',Inter,'Noto Sans Devanagari Variable','Noto Sans Devanagari',system-ui,sans-serif;
      color:#0A1F44;background:#fff;padding:24px;max-width:720px;margin:0 auto;
      -webkit-print-color-adjust:exact;print-color-adjust:exact;
    }
    h1{font-size:20px;margin:0 0 4px;font-weight:700}
    h2{font-size:14px;margin:24px 0 8px;border-bottom:1px solid #c5ddf5;padding-bottom:4px;font-weight:600}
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
