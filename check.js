import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage()
  const errors = []
  page.setDefaultTimeout(10000)
  page.on('pageerror', (err) => {
    errors.push(err)
    console.error(err)
  })
  await page.goto(pathToFileURL('dist/index.html').href)
  const click = (id) => page.locator('#' + id).click()
  const waitTips = (n) =>
    page.waitForFunction(
      (n) => document.querySelector('#count').textContent === String(n),
      n,
    )
  for (const [width, height] of [
    [1200, 800],
    [390, 844],
  ]) {
    await page.setViewportSize({ width, height })
    await page.waitForSelector('.arrow')
    await click('music')
    await click('hint')
    await page.locator('.arrow.focus').dispatchEvent('click')
    await waitTips(1)
    await click('undo')
    await waitTips(0)
    await page.keyboard.press('ArrowRight')
    await waitTips(1)
    await page.keyboard.press('ArrowRight')
    await page.waitForSelector('.arrow')
    await page.keyboard.press('ArrowUp')
    await waitTips(2)
    await page.keyboard.press('ArrowUp')
    await click('advance')
    await waitTips(0)
    await click('prev')
    assert.equal(await page.locator('#par').textContent(), '2')
    console.log('Completed level 1 at', width, height)
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
