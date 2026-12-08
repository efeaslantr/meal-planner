import { expect, test, type Page } from '@playwright/test'

/** Signs in (demo mode accepts anything) and finishes onboarding. */
async function start(page: Page) {
  await page.goto('/')
  await page.getByPlaceholder('you@example.com').fill('e2e@example.com')
  await page.getByPlaceholder('••••••••').fill('password123')
  await page.locator('button[type=submit]').click()
  await expect(page).toHaveURL(/\/onboarding/)
  await page.getByRole('checkbox').check()
  await page.getByRole('button', { name: 'Start planning' }).click()
  await expect(page.getByRole('heading', { name: 'Today' })).toBeVisible()
}

/** The "x kcal left" number in the ring. */
const kcalLeft = (page: Page) => page.getByText('kcal left').locator('xpath=..').locator('span, p, div').first().innerText()

test('signed-out visitors land on the login page with legal links', async ({ page }) => {
  await page.goto('/')
  await expect(page).toHaveURL(/\/login/)
  await page.getByRole('link', { name: 'Privacy' }).click()
  await expect(page.getByRole('heading', { name: 'Privacy policy' })).toBeVisible()
  await page.getByRole('link', { name: 'health disclaimer' }).click()
  await expect(page.getByRole('heading', { name: 'Health disclaimer' })).toBeVisible()
})

test('onboarding needs consent', async ({ page }) => {
  await page.goto('/')
  await page.getByPlaceholder('you@example.com').fill('e2e@example.com')
  await page.getByPlaceholder('••••••••').fill('password123')
  await page.locator('button[type=submit]').click()
  await expect(page.getByRole('button', { name: 'Start planning' })).toBeDisabled()
  await page.getByRole('checkbox').check()
  await expect(page.getByRole('button', { name: 'Start planning' })).toBeEnabled()
})

test('adding a food updates the daily totals at once, removing it undoes them', async ({ page }) => {
  await start(page)
  const before = await kcalLeft(page)

  await page.getByRole('link', { name: 'Add to Snacks' }).click()
  await page.getByPlaceholder(/Search/).fill('simit')
  await page.getByText('Simit').first().click()
  await page.locator('input[inputmode=decimal]').fill('100')
  await page.getByRole('button', { name: /Add to Snacks/ }).click()

  await expect(page.getByRole('heading', { name: 'Today' })).toBeVisible()
  await expect.poll(() => kcalLeft(page)).not.toBe(before)

  await page.locator('li').filter({ hasText: 'Simit' }).getByRole('button', { name: 'Remove' }).first().click()
  await expect.poll(() => kcalLeft(page)).toBe(before)
})

test('a recipe can be created, opened and deleted', async ({ page }) => {
  await start(page)
  await page.getByRole('link', { name: 'Recipes' }).click()
  await page.getByRole('link', { name: 'New' }).click()
  await page.getByPlaceholder('e.g. Red lentil soup').fill('E2E bowl')
  await page.getByRole('button', { name: 'Add ingredient' }).click()
  await page.getByPlaceholder(/Search/).fill('chicken')
  await page.getByText(/Chicken breast/).first().click()
  await page.getByRole('button', { name: 'Save recipe' }).click()

  await expect(page).toHaveURL(/\/recipes$/)
  await page.getByRole('heading', { name: 'E2E bowl' }).click()
  await page.getByRole('button', { name: 'Delete recipe' }).click()
  await page.getByRole('button', { name: /Tap again/ }).click()
  await expect(page).toHaveURL(/\/recipes$/)
  await expect(page.getByRole('heading', { name: 'E2E bowl' })).toHaveCount(0)
})

test('export downloads a JSON file and delete needs the word DELETE', async ({ page }) => {
  await start(page)
  await page.getByRole('link', { name: 'Profile' }).click()

  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Export my data' }).click()
  expect((await download).suggestedFilename()).toMatch(/^meal-planner-export-\d{4}-\d{2}-\d{2}\.json$/)

  await page.getByRole('button', { name: 'Delete account' }).click()
  const confirm = page.getByRole('button', { name: 'Delete forever' })
  await expect(confirm).toBeDisabled()
  await page.getByLabel('Type DELETE to confirm').fill('DELETE')
  await confirm.click()
  await expect(page).toHaveURL(/\/login/)
})

test('guests can start without an email', async ({ page }) => {
  await page.goto('/login')
  await page.getByRole('button', { name: 'Continue as guest' }).click()
  await expect(page).toHaveURL(/\/onboarding/)
})
