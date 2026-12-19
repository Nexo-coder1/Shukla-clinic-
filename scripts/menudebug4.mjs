import { chromium } from '@playwright/test'
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox'] })
const page = await browser.newPage({ viewport: { width: 390, height: 844 } })
await page.goto('http://localhost:4000/customer/s/sharma')
await page.waitForTimeout(1500)
const c = page.getByRole('button', { name: 'Accept all' }); if (await c.count()) await c.click()
await page.getByRole('button', { name: 'Open app menu' }).click()
await page.waitForTimeout(300)
console.log(await page.evaluate(() => {
  const h = document.querySelector('.menu-panel-head')
  const d = h?.firstElementChild
  const r = (e) => { const b=e.getBoundingClientRect(); return {x:b.x,w:b.width,h:b.height} }
  return { head: r(h), div: r(d), display: getComputedStyle(h).display, divFlex: getComputedStyle(d).flex, small: r(d.querySelector('small')) }
}))
await browser.close()
