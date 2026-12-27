import { expect, Locator, Page, test } from '@playwright/test'

const LIBRARIES = [
  'ngx-pass-code',
  'ngx-numeric-range-form-field',
  'ngx-phone-form-field',
  'ngx-time-range-form-field',
  'ngx-overflow-tooltip',
  'ngx-chips-field',
  'ngx-session-timeout',
  'ngx-time-ago-pipes'
]

const demoCard = (page: Page, title: string) =>
  page
    .locator('.demo-card')
    .filter({ has: page.getByRole('heading', { name: title, exact: true }) })

test('home page lists every library', async ({ page }) => {
  await page.goto('./')

  await expect(page.locator('.lib__name')).toHaveText(LIBRARIES)
})

for (const library of LIBRARIES) {
  test(`${library} demo opens from the home page`, async ({ page }) => {
    await page.goto('./')
    await page.locator('.lib__name', { hasText: library }).click()

    await expect(page).toHaveURL(new RegExp(`/${library}$`))
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      `${library} demo`
    )
  })
}

test('home page and every demo render without console errors', async ({
  page
}) => {
  const errors: string[] = []
  const fallbackDocuments = new Set<string>()
  page.on('pageerror', error => errors.push(error.message))
  page.on('response', response => {
    // GitHub Pages answers a deep link with its 404.html fallback and status 404.
    if (response.status() === 404 && response.request().isNavigationRequest()) {
      fallbackDocuments.add(response.url())
    }
  })
  page.on('console', message => {
    if (
      message.type() === 'error' &&
      !fallbackDocuments.has(message.location().url)
    ) {
      errors.push(message.text())
    }
  })

  for (const path of ['./', ...LIBRARIES.map(library => `./${library}`)]) {
    await page.goto(path)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  }

  expect(errors).toEqual([])
})

const BORDERS = [
  ['ngx-pass-code', 'input', '--ngx-pass-code-border-color'],
  [
    'ngx-numeric-range-form-field',
    '.field__control',
    '--ngx-nrff-border-color'
  ],
  ['ngx-phone-form-field', '.field__control', '--ngx-pff-border-color'],
  ['ngx-time-range-form-field', '.field__control', '--ngx-trff-border-color'],
  ['ngx-chips-field', '.field__control', '--ngx-cf-border-color']
]

for (const [library, element, property] of BORDERS) {
  test(`${library} takes its border color from a parent`, async ({ page }) => {
    await page.goto(`./${library}`)
    const border = page.locator(library).locator(element).first()

    await expect(border).toBeVisible()

    await page.addStyleTag({ content: `body { ${property}: rgb(255, 0, 0) }` })

    await expect(border).toHaveCSS('border-top-color', 'rgb(255, 0, 0)')
  })
}

test('phone flags take their size and corners from a parent', async ({
  page
}) => {
  await page.goto('./ngx-phone-form-field')
  const flag = page.locator('ngx-phone-flag').first()

  await expect(flag).toBeVisible()

  await page.addStyleTag({
    content: 'body { --ngx-pff-flag-width: 60px; --ngx-pff-flag-radius: 5px }'
  })

  await expect(flag).toHaveCSS('width', '60px')
  await expect(flag.locator('.flag')).toHaveCSS('border-radius', '5px')
})

test('pass code fills box by box and updates the form', async ({ page }) => {
  await page.goto('./ngx-pass-code')
  const card = demoCard(page, 'Text code')

  await expect(card.locator('.chips')).toContainText('Untouched')

  await card.getByRole('button', { name: 'Reset', exact: true }).click()
  await card.locator('ngx-pass-code input').first().click()
  await page.keyboard.type('hello')

  await expect(card.locator('.chip--value')).toHaveText('value: "HELLO"')
  await expect(card.getByText('Valid', { exact: true })).toBeVisible()
  await expect(card.getByText('Touched', { exact: true })).toBeVisible()
})

test('typing replaces a prefilled pass code after a click', async ({
  page
}) => {
  await page.goto('./ngx-pass-code')
  const card = demoCard(page, 'Text code')
  const first = card.locator('ngx-pass-code input').first()

  await expect(card.locator('.chip--value')).toHaveText('value: "76"')
  await expect(first).toBeFocused()

  await first.click()

  await expect(first).toHaveJSProperty('selectionStart', 0)
  await expect(first).toHaveJSProperty('selectionEnd', 1)

  await page.keyboard.type('hello')

  await expect(card.locator('.chip--value')).toHaveText('value: "HELLO"')
})

test('numeric range validates order, marks touched and resets', async ({
  page
}) => {
  await page.goto('./ngx-numeric-range-form-field')
  const card = demoCard(page, 'Basic range')
  const from = card.getByLabel('Pick a range From')
  const to = card.getByLabel('Pick a range To')

  await expect(card.getByText('Untouched', { exact: true })).toBeVisible()

  await from.fill('60')
  await to.fill('50')
  await to.blur()

  await expect(card.getByText('Invalid', { exact: true })).toBeVisible()
  await expect(card.getByText('Touched', { exact: true })).toBeVisible()

  await to.fill('70')

  await expect(card.getByText('Valid', { exact: true })).toBeVisible()

  await card.getByRole('button', { name: 'Reset range' }).click()

  await expect(card.locator('.chip--value')).toHaveText('value: null')
  await expect(from).toHaveValue('')
})

test('reset returns a required range to untouched', async ({ page }) => {
  await page.goto('./ngx-numeric-range-form-field')
  const card = demoCard(page, 'Validated range')
  const from = card.locator('.field__input').first()

  await from.fill('2')
  await from.blur()

  await expect(card.getByText('Touched', { exact: true })).toBeVisible()

  await card.getByRole('button', { name: 'Reset range' }).click()

  await expect(card.locator('.chip--value')).toHaveText('value: null')
  await expect(card.getByText('Untouched', { exact: true })).toBeVisible()
})

test('time range validates order and marks touched', async ({ page }) => {
  await page.goto('./ngx-time-range-form-field')
  const card = demoCard(page, 'Basic range')
  const start = card.locator('.field__input').first()
  const end = card.locator('.field__input').last()

  await expect(card.getByText('Untouched', { exact: true })).toBeVisible()

  await start.fill('18:00')
  await end.fill('08:00')
  await end.blur()

  await expect(card.getByText('Invalid', { exact: true })).toBeVisible()
  await expect(card.getByText('Touched', { exact: true })).toBeVisible()

  await end.fill('19:00')

  await expect(card.getByText('Valid', { exact: true })).toBeVisible()
})

test('phone number is stored as E.164 and marks touched', async ({ page }) => {
  await page.goto('./ngx-phone-form-field')
  const card = demoCard(page, 'Basic phone')
  const phone = card.locator('.field__input')

  await expect(card.getByText('Untouched', { exact: true })).toBeVisible()

  await phone.pressSequentially('2015550123')
  await phone.blur()

  await expect(card.locator('.chip--value')).toHaveText('value: "+12015550123"')
  await expect(card.getByText('Valid', { exact: true })).toBeVisible()
  await expect(card.getByText('Touched', { exact: true })).toBeVisible()
})

test('overflow tooltip follows live text changes', async ({ page }) => {
  await page.goto('./ngx-overflow-tooltip')
  const card = demoCard(page, 'MutationObserver in action')
  const content = card.getByLabel('Live content')
  const badge = card.locator('.badge')

  await content.fill('a')

  await expect(badge).toHaveText('fits')

  await content.fill('long text '.repeat(60))

  await expect(badge).toHaveText('truncated')
})

test('chips are added, blocked as duplicates and removed by keyboard', async ({
  page
}) => {
  await page.goto('./ngx-chips-field')
  const card = demoCard(page, 'Basic tags')
  const value = card.locator('.chip--value')
  const input = card.getByLabel('Tags', { exact: true })

  await expect(value).toHaveText('value: [ "angular", "signals" ]')

  await input.click()
  await page.keyboard.type('forms,')
  await page.keyboard.type('rxjs')
  await page.keyboard.press('Enter')

  await expect(value).toHaveText(
    'value: [ "angular", "signals", "forms", "rxjs" ]'
  )
  await expect(input).toHaveValue('')

  await page.keyboard.type('forms,')

  await expect(input).toHaveValue('forms')
  await expect(card.getByRole('status')).toHaveText(
    'forms is already in the list'
  )

  await input.clear()
  await page.keyboard.press('Backspace')
  await page.keyboard.press('ArrowLeft')
  await page.keyboard.press('ArrowLeft')
  await page.keyboard.press('Delete')

  await expect(value).toHaveText('value: [ "angular", "forms" ]')
  await expect(card.getByRole('button', { name: 'Remove forms' })).toBeFocused()
  await expect(card.getByText('Untouched', { exact: true })).toBeVisible()
})

test('a pasted list becomes chips and the validators react', async ({
  page
}) => {
  await page.goto('./ngx-chips-field')
  const card = demoCard(page, 'Validated recipients')
  const input = card.getByLabel('Recipients')

  await input.focus()
  await input.blur()

  await expect(card.locator('.error-list')).toHaveText(
    'Minimum number of items: 1'
  )

  await input.evaluate(element => {
    const clipboardData = new DataTransfer()
    clipboardData.setData('text', 'ana@example.com\nivo@example.com, nope')
    element.dispatchEvent(
      new ClipboardEvent('paste', {
        clipboardData,
        bubbles: true,
        cancelable: true
      })
    )
  })

  await expect(card.locator('.error-list')).toHaveText('Invalid items: nope')

  await card.getByRole('button', { name: 'Remove nope' }).click()

  await expect(card.getByText('Valid', { exact: true })).toBeVisible()
})

test('chips work with a reactive form control', async ({ page }) => {
  await page.goto('./ngx-chips-field')
  const card = demoCard(page, 'Reactive Forms')

  await card.getByLabel('Skills').pressSequentially('testing,')

  await expect(card.locator('.chip--value')).toHaveText(
    'value: [ "typescript", "testing" ]'
  )

  await card.getByRole('button', { name: 'Clear all' }).click()

  await expect(card.locator('.chip--value')).toHaveText('value: []')
})

const sessionTabs = (page: Page) =>
  ['Tab 1', 'Tab 2'].map(title => {
    const tab = page.getByTitle(title).contentFrame()

    return {
      tab,
      account: tab.getByText('Signed in as Ana'),
      warning: tab.getByRole('dialog', { name: 'Are you still there?' }),
      signIn: tab.getByRole('button', { name: 'Sign in' }),
      signOut: tab.locator('header').getByRole('button', { name: 'Sign out' })
    }
  })

// A tab hears about another one after the clock has stopped, so time has to go on while waiting.
const expectSoon = (
  page: Page,
  locator: Locator,
  state: 'visible' | 'hidden'
) =>
  expect(async () => {
    await page.clock.runFor(20)
    expect(await locator.isVisible()).toBe(state === 'visible')
  }).toPass({ intervals: [20], timeout: 5_000 })

const openSessionTabs = async (page: Page) => {
  await page.clock.install({ time: '2026-01-01T12:00:00' })
  await page.goto('./ngx-session-timeout')
  const [first, second] = sessionTabs(page)

  await expect(first.signIn).toBeVisible()
  await expect(second.signIn).toBeVisible()

  await page.clock.pauseAt('2026-01-01T12:10:00')
  await first.signIn.click()

  await expectSoon(page, first.account, 'visible')
  await expectSoon(page, second.account, 'visible')

  return [first, second]
}

test('session tabs warn, continue and end together', async ({ page }) => {
  const [first, second] = await openSessionTabs(page)
  await page.clock.runFor(9_000)

  await expect(first.warning).toBeHidden()

  await page.clock.runFor(1_500)

  await expect(first.warning.getByRole('timer')).toHaveText('20')
  await expect(second.warning.getByRole('timer')).toHaveText('20')

  await first.tab.locator('body').hover({ position: { x: 20, y: 20 } })
  await first.tab.locator('body').hover({ position: { x: 40, y: 30 } })

  await expectSoon(page, first.warning, 'hidden')
  await expectSoon(page, second.warning, 'hidden')

  await page.clock.runFor(31_000)

  await expect(
    first.tab.getByText('Signed out after 30 seconds without activity.')
  ).toBeVisible()
  await expect(second.signIn).toBeVisible()
  await expect(second.warning).toBeHidden()
})

test('a sign-out in one session tab ends the other', async ({ page }) => {
  const [first, second] = await openSessionTabs(page)
  await second.signOut.click()

  await expectSoon(page, first.signIn, 'visible')
  await expect(
    first.tab.getByText('Signed out in one tab, so signed out in all of them.')
  ).toBeVisible()
})

test('only the button closes the warning when activity may not', async ({
  page
}) => {
  const [first, second] = await openSessionTabs(page)
  await page.getByLabel('Only the button closes the warning').check()
  await page.clock.runFor(15_000)
  await first.tab.locator('body').hover({ position: { x: 20, y: 20 } })
  await first.tab.locator('body').hover({ position: { x: 40, y: 30 } })
  await page.clock.runFor(1_000)

  await expect(first.warning).toBeVisible()

  await first.warning.getByRole('button', { name: 'Stay signed in' }).click()

  await expectSoon(page, first.warning, 'hidden')
  await expectSoon(page, second.warning, 'hidden')
  await expect(second.account).toBeVisible()
})

test('a key press on the button calls keepalive once', async ({ page }) => {
  const [first] = await openSessionTabs(page)
  const calls = first.tab.getByText('Keepalive calls from this tab')
  await page.clock.runFor(12_000)

  await expect(first.warning).toBeVisible()

  const before = Number((await calls.textContent())?.match(/\d+/)?.[0])
  await first.warning
    .getByRole('button', { name: 'Stay signed in' })
    .press('Enter')

  await expectSoon(page, first.warning, 'hidden')

  await page.clock.runFor(2_000)

  await expect(calls).toHaveText(`Keepalive calls from this tab: ${before + 1}`)
})

test('a session does not survive sleep, and a reload does not renew it', async ({
  page
}) => {
  const [first] = await openSessionTabs(page)
  await page.clock.fastForward('01:00:00')
  await first.tab.locator('body').hover({ position: { x: 20, y: 20 } })
  await page.clock.runFor(100)

  await expect(first.signIn).toBeVisible()

  await first.signIn.click()
  await page.clock.runFor(12_000)
  await page.reload()
  await page.clock.runFor(1_000)

  await expect(first.warning).toBeVisible()

  await page.goto('about:blank')
  await page.clock.fastForward('01:00')
  await page.goto('./ngx-session-timeout')
  await page.clock.runFor(1_000)

  await expect(first.signIn).toBeVisible()
})

test('separate browser tabs share one session and one keepalive', async ({
  context
}) => {
  const tabs = [await context.newPage(), await context.newPage()]

  for (const tab of tabs) {
    await tab.goto('./?session-tab')
  }

  const [first, second] = tabs
  await first.getByRole('button', { name: 'Sign in' }).click()

  await expect(second.getByText('Signed in as Ana')).toBeVisible()

  await second.waitForTimeout(6_000)
  const counts = await Promise.all(
    tabs.map(tab => tab.getByText('Keepalive calls').textContent())
  )

  expect(counts.map(text => Number(text?.match(/\d+/)?.[0])).sort()).toEqual([
    0, 1
  ])

  await second.getByRole('button', { name: 'Sign out' }).click()

  await expect(first.getByRole('button', { name: 'Sign in' })).toBeVisible()
})

test('the warning in a session tab does not interrupt typing elsewhere', async ({
  page
}) => {
  const [first] = await openSessionTabs(page)
  const draft = page.getByLabel('Draft')
  await draft.pressSequentially('hel')
  await page.clock.runFor(1_000)

  await expect(page.getByText('Not saved yet')).toBeVisible()

  await page.clock.runFor(1_600)

  await expect(page.getByText('Draft saved')).toBeVisible()

  await page.clock.runFor(9_000)

  await expect(first.warning).toBeVisible()

  await page.keyboard.type('lo')

  await expect(draft).toHaveValue('hello')
})

test('time pipes update themselves and follow the language', async ({
  page
}) => {
  await page.clock.install({ time: '2027-03-12T12:00:00' })
  await page.goto('./ngx-time-ago-pipes')
  await page.clock.pauseAt('2027-03-12T12:01:00')
  await page.reload()

  const times = page.locator('.feed__time')

  await expect(times).toHaveText([
    '5 seconds ago',
    '52 seconds ago',
    '14 minutes ago',
    '3 hours ago',
    '2 days ago'
  ])

  await page.clock.runFor(8_000)

  await expect(times.nth(0)).toHaveText('13 seconds ago')
  await expect(times.nth(1)).toHaveText('1 minute ago')

  await page.getByRole('button', { name: 'New entry' }).click()
  await page.clock.runFor(100)

  await expect(times.nth(0)).toHaveText('now')

  await page.getByRole('button', { name: 'Hrvatski' }).click()
  await page.clock.runFor(100)

  await expect(times.nth(3)).toHaveText('prije 14 minuta')
  await expect(page.getByTestId('calendar')).toContainText('jučer')
  await expect(page.getByTestId('durations')).toContainText('2 sata')
})

test('time pipes write only the text that changes', async ({ page }) => {
  await page.goto('./ngx-time-ago-pipes')
  await expect(page.locator('.feed__time').first()).toHaveText(/seconds ago/)
  await page.evaluate(() => {
    const changed = new Set<Node>()
    new MutationObserver(records =>
      records.forEach(({ target }) => changed.add(target))
    ).observe(document.body, {
      subtree: true,
      characterData: true,
      childList: true,
      attributes: true
    })
    Object.assign(window, { changed })
  })
  await page.waitForTimeout(2_500)

  // Two entries of the feed count seconds, and so does the countdown to New Year.
  expect(
    await page.evaluate(
      () => (window as unknown as { changed: Set<Node> }).changed.size
    )
  ).toBeLessThanOrEqual(3)
})

test.describe('in New York', () => {
  test.use({ timezoneId: 'America/New_York' })

  test('time pipes know the time in other cities', async ({ page }) => {
    await page.clock.setFixedTime('2027-01-15T12:00:00Z')
    await page.goto('./ngx-time-ago-pipes')

    const rows = demoCard(page, 'Time zones by name').locator('tbody tr')

    await expect(rows).toHaveText([
      /Zagreb\s*13:00\s*07:00/,
      /New York\s*07:00\s*07:00/,
      /Tokyo\s*21:00\s*07:00/
    ])
  })
})

test('a countdown ends with its own text', async ({ page }) => {
  await page.goto('./ngx-time-ago-pipes')
  const tea = page.getByTestId('tea')

  await page.getByRole('button', { name: 'Make tea' }).click()

  await expect(tea).toHaveText(/0:0[45]/)
  await expect(tea).toHaveText('Tea is ready', { timeout: 7_000 })
})

test('duration and date range follow their inputs', async ({ page }) => {
  await page.goto('./ngx-time-ago-pipes')
  const durations = page.getByTestId('durations').getByRole('listitem')
  const range = page.getByTestId('range')

  await expect(durations).toHaveText([
    '2 hours, 15 minutes',
    '2h 15m',
    '2:15:00'
  ])

  await page.getByRole('slider').fill('90000')

  await expect(durations).toHaveText(['1 day, 1 hour', '1d 1h', '25:00:00'])

  await page.getByLabel('From').fill('2027-03-12')
  await page.getByLabel('To').fill('2027-03-15')

  await expect(range).toHaveText(/^Mar 12\s*–\s*15, 2027$/)

  await page.getByLabel('To').fill('2027-04-02')

  await expect(range).toHaveText(/^Mar 12\s*–\s*Apr 2, 2027$/)
})
