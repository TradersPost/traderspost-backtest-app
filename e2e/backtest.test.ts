// The built app in a browser, against the mock.
import { test as base, expect, type Page } from '@playwright/test'

/** Fails a test when the page logs an error, as one the security policy stops. */
const test = base.extend<{ noErrors: undefined }>({
    noErrors: [
        async ({ page }, use) => {
            const errors: string[] = []
            page.on('pageerror', error => errors.push(error.message))
            page.on('console', message => {
                if (message.type() === 'error') {
                    errors.push(message.text())
                }
            })
            await use(undefined)
            expect(errors).toEqual([])
        },
        { auto: true },
    ],
})

async function signIn(page: Page): Promise<void> {
    await page.goto('/')
    await page.getByRole('button', { name: 'Sign in to TradersPost' }).click()
    await page.getByRole('link', { name: 'Allow' }).click()
    await expect(rows(page).first()).toBeVisible()
}
const rows = (page: Page) => page.locator('tr:has(td[data-label="Net P&L"])')
const totals = (page: Page) =>
    page.getByRole('region', { name: 'Results' }).first()
const notes = (page: Page) => page.getByRole('list', { name: 'Notes' })

test('a change of an input runs the test again', async ({ page }) => {
    await signIn(page)
    await expect(notes(page)).toContainText('Simulated on past prices')
    const before = await totals(page).textContent()
    await page.getByRole('textbox', { name: 'Slow', exact: true }).fill('50')
    await expect(totals(page)).not.toHaveText(before ?? '')
})

test('another strategy brings its own inputs', async ({ page }) => {
    await signIn(page)
    await page
        .getByRole('combobox', { name: 'Strategy' })
        .selectOption('Breakout')

    await expect(
        page.getByRole('textbox', { name: 'Bars', exact: true }),
    ).toHaveValue('40')
    await expect(page.getByRole('textbox', { name: 'Slow' })).toHaveCount(0)
})

test('a trade opens, and is shown on the chart', async ({ page }) => {
    await signIn(page)
    await rows(page).last().click()
    const dialog = page.getByRole('dialog')
    await expect(dialog.getByRole('heading', { name: 'Exit' })).toBeVisible()
    await dialog.getByRole('button', { name: 'Show on the chart' }).click()

    await expect(dialog).toBeHidden()
    await expect(page.getByRole('region', { name: 'Chart' })).toBeInViewport()
})

test('looks for better inputs, and uses them', async ({ page }) => {
    await signIn(page)
    const study = page.getByRole('region', { name: 'Study' })
    await study.getByRole('checkbox', { name: /Stop loss/ }).uncheck()
    await study.getByRole('button', { name: /^Try all/ }).click()
    const best = study.getByRole('table', { name: 'The best inputs' })
    await best.getByRole('button', { name: 'Use' }).first().click()
    await expect(best.getByRole('button', { name: 'Used' })).toBeVisible()
    await study.getByRole('button', { name: 'Walk forward' }).click()
    await expect(
        study.getByRole('table', { name: 'Walking forward' }),
    ).toBeVisible()
})

test('trades another symbol with the same money', async ({ page }) => {
    await signIn(page)
    const more = page.getByRole('region', { name: 'More symbols' })
    await more.getByRole('combobox').fill('MSFT')
    await page.getByRole('option', { name: /^MSFT/ }).first().click()
    await expect(
        more.getByRole('button', { name: 'Remove MSFT' }),
    ).toBeVisible()
    await expect(
        page.getByRole('heading', { name: 'Symbols', exact: true }),
    ).toBeVisible()
})

test('saves the trades as a file', async ({ page }) => {
    await signIn(page)
    const saved = page.waitForEvent('download')
    await page.getByRole('button', { name: 'Save as CSV' }).click()

    expect((await saved).suggestedFilename()).toMatch(/\.csv$/)
})

test('says what is wrong, and shows no numbers with it', async ({ page }) => {
    await signIn(page)
    // Nothing was traded in the year 1990.
    const fields = page.getByRole('region', { name: 'Test' })
    await fields.getByLabel('From').fill('1990-01-01')
    await fields.getByLabel('To', { exact: true }).fill('1990-02-01')

    await expect(page.getByRole('alert')).toBeVisible()
    await expect(totals(page)).toHaveCount(0)
})

test('it asks for nothing that could trade', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('button', { name: 'Sign in to TradersPost' }).click()
    await page.getByRole('link', { name: 'Allow' }).waitFor()

    expect(new URL(page.url()).searchParams.get('scope')?.split(' ')).toEqual([
        'read:account',
        'read:trading',
        'stream:market',
        'stream:trading',
    ])
})

test('nothing is wider than a phone', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 })
    await signIn(page)

    expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(375)
})

test('signs out', async ({ page }) => {
    await signIn(page)
    await page.getByRole('button', { name: 'Sign out' }).click()

    await expect(
        page.getByRole('button', { name: 'Sign in to TradersPost' }),
    ).toBeVisible()
})
