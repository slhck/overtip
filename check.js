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
    // The north tip blocks the green stack but still permits another tip.
    await page.keyboard.press('ArrowUp')
    await waitTips(1)
    assert.doesNotMatch(await page.innerText('#notice'), /Stranded/)
    await click('hint')
    assert.match(await page.innerText('#notice'), /Undo 1 tip/)
    await click('undo')
    await waitTips(0)
    await page.keyboard.press('ArrowLeft')
    await waitTips(1)
    await click('hint')
    await page.locator('.arrow.focus').dispatchEvent('click')
    await waitTips(2)
    await page.keyboard.press('ArrowUp')
    await click('advance')
    await waitTips(0)
    await click('choose')
    assert.match(await page.locator('.levels button').first().innerText(), /✓/)
    await page.locator('.levels button').last().click()
    assert.match(await page.innerText('#level'), /Last Call/i)
    assert.equal(await page.innerText('#par'), '9')
    await click('next')
    assert.equal(await page.locator('#par').textContent(), '2')
    console.log('Completed level 1 at', width, height)
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
