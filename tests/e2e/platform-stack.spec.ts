import { expect, test, type Page } from '@playwright/test'

const layers = [
  {
    marker: 'l3',
    label: 'L3 Developer Platform',
    title: 'L3 Developer Platform',
    tools: [
      'GitHub',
      'GitHub Actions',
      'Argo CD',
      'Sonar',
      'JFrog',
      'Backstage',
    ],
    narrative: 'Backstage gives developers a place',
    action: 'Explore Multicloud GitOps',
    href: '/projects/multicloud-gitops/',
    points: [
      [330, 110],
      [198, 110],
      [465, 132],
      [330, 215],
    ],
  },
  {
    marker: 'l2',
    label: 'L2 AI Infrastructure',
    title: 'L2 AI Infrastructure',
    tools: ['vLLM', 'LiteLLM', 'GPUs'],
    narrative: 'time to first token',
    action: 'View my experience',
    href: '/#experience',
    points: [
      [330, 235],
      [172, 205],
      [470, 234],
      [330, 284],
    ],
  },
  {
    marker: 'l1',
    label: 'L1 Infrastructure',
    title: 'L1 Infrastructure & Observability',
    tools: ['Kubernetes', 'Terraform', 'Prometheus', 'Grafana'],
    narrative: 'Per-volume metrics',
    action: 'Explore Local PVC Exporter',
    href: '/projects/local-pvc-exporter/',
    points: [
      [330, 329],
      [153, 306],
      [485, 332],
      [330, 383],
    ],
  },
  {
    marker: 'l0',
    label: 'L0 Cloud & Bare Metal',
    title: 'L0 Cloud & Bare Metal',
    tools: ['AWS', 'Google Cloud (GCP)', 'Bare metal'],
    narrative: 'On physical servers',
    action: 'View my experience',
    href: '/#experience',
    points: [
      [330, 428],
      [145, 402],
      [505, 435],
      [330, 481],
    ],
  },
] as const

const stack = (page: Page) => page.locator('.platform-stack')
const dialog = (page: Page) => page.getByRole('dialog')
const trigger = (page: Page, name: string) =>
  stack(page).getByRole('button', { name, exact: true })

async function openHome(page: Page) {
  await page.goto('/')
  await expect(stack(page).getByRole('button')).toHaveText(
    layers.map(({ label }) => label),
  )
}

async function plateCoordinates(page: Page) {
  const art = stack(page).locator('.stack-hit-areas')
  const box = (await art.boundingBox())!
  const [, , width, height] = (await art.getAttribute('viewBox'))!
    .split(' ')
    .map(Number)
  return (x: number, y: number) => ({
    x: box.x + box.width * (x / width!),
    y: box.y + box.height * (y / height!),
  })
}

test('tabs through four labels and follows each dialog destination', async ({
  page,
  context,
  isMobile,
}) => {
  await openHome(page)
  const controls = stack(page).getByRole('button')
  await expect(stack(page).getByRole('tooltip')).toHaveCount(0)
  await page.getByRole('link', { name: 'LinkedIn' }).first().focus()
  for (const { marker, title } of layers) {
    await page.keyboard.press('Tab')
    const button = trigger(page, title)
    await expect(button).toBeFocused()
    await expect(button).toHaveAttribute('aria-haspopup', 'dialog')
    await expect(stack(page)).toHaveAttribute('data-active', marker)
  }
  await page.keyboard.press('Tab')
  await expect(stack(page)).not.toHaveAttribute('data-active')

  for (const layer of layers) {
    const button = trigger(page, layer.title)
    await button.focus()
    await button.press(layer.marker === 'l3' ? 'Space' : 'Enter')
    await expect(dialog(page)).toHaveAccessibleName(layer.title)
    await expect(dialog(page)).toContainText(layer.narrative)
    await expect(
      dialog(page)
        .getByRole('list', { name: 'Technologies' })
        .getByRole('listitem'),
    ).toHaveText([...layer.tools])
    await expect(dialog(page).getByRole('link')).toHaveCount(1)
    const action = dialog(page).getByRole('link', { name: layer.action })
    await expect(action).toHaveAttribute('href', layer.href)
    if (layer.marker === 'l2' && !isMobile) {
      const [newTab] = await Promise.all([
        context.waitForEvent('page'),
        action.click({ modifiers: ['ControlOrMeta'] }),
      ])
      await expect(newTab).toHaveURL(/#experience$/)
      await expect(dialog(page)).toBeVisible()
      await expect(page).toHaveURL('/')
      await newTab.close()
    }
    await action.press('Enter')
    await expect(page).toHaveURL(new RegExp(`${layer.href}$`))
    await expect(dialog(page)).toHaveCount(0)
    if (layer.href.includes('#')) {
      await expect(page.locator('#experience')).toBeFocused()
      await expect(page.locator('#experience-heading')).toBeInViewport()
    } else await expect(page.getByRole('heading', { level: 1 })).toBeFocused()
    await page.goBack()
    await expect(page).toHaveURL('/')
    await expect(dialog(page)).toHaveCount(0)
    await expect(controls).toHaveCount(4)
  }
})

test('hits exposed decks, shoulders and edges with one gesture and leaves air gaps inactive', async ({
  page,
  hasTouch,
}) => {
  await openHome(page)
  await stack(page).evaluate((element) =>
    element.scrollIntoView({ block: 'center' }),
  )
  const point = await plateCoordinates(page)
  const activate = async (x: number, y: number) => {
    const coordinates = point(x, y)
    if (hasTouch) await page.touchscreen.tap(coordinates.x, coordinates.y)
    else await page.mouse.click(coordinates.x, coordinates.y)
  }
  const close = dialog(page).getByRole('button', { name: 'Close', exact: true })
  for (const layer of layers) {
    const label = trigger(page, layer.title)
    for (const [x, y] of layer.points) {
      await test.step(`${layer.marker} at ${x}, ${y}`, async () => {
        await activate(x!, y!)
        await expect(dialog(page)).toHaveCount(1)
        await expect(dialog(page)).toHaveAccessibleName(layer.title)
        await close.click()
        await expect(label).toBeFocused()
      })
    }
    if (hasTouch) await label.tap()
    else await label.click()
    await expect(dialog(page)).toHaveAccessibleName(layer.title)
    await page.keyboard.press('Escape')
    await expect(label).toBeFocused()
  }
  // Opposite shoulders leave air between the solid outlines. Circuit traces
  // and a desktop leader endpoint occupy additional non-interactive points.
  for (const [x, y] of [
    [175, 166],
    [157, 268],
    [142, 357],
    [88, 339],
    [475, 481],
    [484, 47],
  ]) {
    await activate(x!, y!)
    await expect(dialog(page)).toHaveCount(0)
  }
})

test('keeps the active hover preview over its leader, label and note and dismisses it with Escape', async ({
  page,
  isMobile,
}) => {
  test.skip(
    isMobile,
    'Wide layout uses a mouse and shows the secondary preview.',
  )
  await page.setViewportSize({ width: 1348, height: 925 })
  await openHome(page)
  const layer = layers[0]
  const label = trigger(page, layer.title)
  const note = stack(page).getByRole('tooltip')
  const point = await plateCoordinates(page)
  const move = async (x: number, y: number) => {
    const position = point(x, y)
    await page.mouse.move(position.x, position.y, { steps: 4 })
  }
  await move(426, 91)
  await expect(stack(page)).toHaveAttribute('data-active', 'l3')
  await expect(note).toHaveText(layer.tools.join(' · '))
  await move(445, 80)
  await move(477, 47)
  await expect(note).toBeVisible()
  await label.hover()
  await expect(note).toBeVisible()
  const bounds = (await note.boundingBox())!
  await page.mouse.move(bounds.x + bounds.width / 2, bounds.y + 6, { steps: 5 })
  await expect(note).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(note).toHaveCount(0)
  await expect(dialog(page)).toHaveCount(0)
  await page.mouse.move(2, 2)
  await label.focus()
  await expect(note).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(label).toBeFocused()
  await expect(note).toHaveCount(0)
  await label.press('Space')
  await expect(dialog(page)).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(label).toBeFocused()
  await expect(note).toHaveCount(0)
  await page.keyboard.press('Tab')
  await expect(note).toHaveText('vLLM · LiteLLM · GPUs')
})

test('keeps labels and the long developer dialog usable through breakpoints, zoom and forced colors', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'Explicit viewport and zoom sweep uses desktop Chromium.')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await openHome(page)
  const labels = stack(page).getByRole('button')
  for (const width of [320, 390, 780, 781, 900, 901, 1080, 1081, 1348]) {
    await page.setViewportSize({ width, height: 925 })
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width)
    for (const label of await labels.all()) {
      const bounds = (await label.boundingBox())!
      expect(bounds.x).toBeGreaterThanOrEqual(0)
      expect(bounds.x + bounds.width).toBeLessThanOrEqual(width)
      expect(bounds.height).toBeGreaterThanOrEqual(44)
    }
    if (width <= 1080)
      await expect(stack(page).locator('.stack-leaders')).toBeHidden()
    else await expect(stack(page).locator('.stack-leaders')).toBeVisible()
  }
  const label = labels.first()
  await page.emulateMedia({ forcedColors: 'active' })
  await label.focus()
  await expect(label).toHaveCSS('outline-style', 'solid')
  await expect(stack(page).locator('.plate-outline')).not.toHaveCSS(
    'stroke',
    'none',
  )
  await expect(stack(page).locator('.plate-outline')).toHaveCSS(
    'animation-name',
    'none',
  )
  // A 700 × 630 window exposes 350 × 315 CSS pixels at 200% browser zoom.
  await page.setViewportSize({ width: 350, height: 315 })
  await label.press('Enter')
  await expect(dialog(page)).toHaveAccessibleName(layers[0].title)
  const tags = await dialog(page).getByRole('listitem').all()
  const tagBoxes = await Promise.all(tags.map((tag) => tag.boundingBox()))
  expect(new Set(tagBoxes.map((box) => box?.y)).size).toBeGreaterThan(1)
  const action = dialog(page).getByRole('link', { name: layers[0].action })
  const content = dialog(page).locator('.dialog-content')
  expect(
    await content.evaluate((element) => element.scrollHeight),
  ).toBeGreaterThan(await content.evaluate((element) => element.clientHeight))
  await action.focus()
  await expect(action).toBeInViewport()
  await expect(
    dialog(page).getByRole('button', { name: 'Close' }),
  ).toBeInViewport()
})
