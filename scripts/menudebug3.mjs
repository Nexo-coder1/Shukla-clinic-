import { chromium } from '@playwright/test'
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox'] })
const page = await browser.newPage({ viewport: { width: 390, height: 844 } })
await page.goto('http://localhost:4000/customer/s/sharma')
await page.waitForTimeout(1500)
const c = page.getByRole('button', { name: 'Accept all' }); if (await c.count()) await c.click()
await page.getByRole('button', { name: 'Open app menu' }).click()
await page.waitForTimeout(400)
console.log(await page.evaluate(() => {
  const m = document.querySelector('.menu-panel')
  if (!m) return 'none'
  const r = m.getBoundingClientRect()
  const cs = getComputedStyle(m)
  return { x: r.x, y: r.y, w: r.width, h: r.height, pos: cs.position, transform: cs.transform, parent: m.parentElement?.tagName }
}))
await browser.close()
