import { expect, test } from '@playwright/test'

/**
 * The app opens without a server behind it: every call to the API, the hub or the sign-in server is
 * answered "not here". Then nothing may have thrown, the page must still answer (a redirect loop
 * locks it), and the app must have either drawn something or handed the visitor to the sign-in
 * server, as a staff app does for someone not signed in. How it looks is the owner's to judge.
 */
test('opens without an uncaught error, and draws or hands over to the sign-in', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.route(/\/(api|hub|auth|realms)\//, (route) => route.fulfill({ status: 404, body: '' }))

  await page.goto('/')
  await page.waitForTimeout(4_000)

  const answers = await Promise.race([
    page.evaluate(() => true),
    new Promise<false>((resolve) => setTimeout(() => resolve(false), 3_000)),
  ])
  expect(answers, 'the page stopped answering (a loop?)').toBe(true)
  const signIn = /\/protocol\/openid-connect\/auth/.test(page.url())
  if (!signIn) {
    const drawn = await page.evaluate(
      () => document.body.innerText.trim().length + document.body.querySelectorAll('svg,img,canvas').length
    )
    expect(drawn, 'nothing drawn and no hand-over to the sign-in').toBeGreaterThan(0)
  }
  expect(errors).toEqual([])
})
