import { writeFile } from 'node:fs/promises'
import { expect, test } from '@playwright/test'

type RGB = [number, number, number]
function rgb(hex: string): RGB {
  if (hex.length === 4)
    hex = '#' + [...hex.slice(1)].map((digit) => digit + digit).join('')
  return [1, 3, 5].map((start) =>
    Number.parseInt(hex.slice(start, start + 2), 16),
  ) as RGB
}

function contrast(first: RGB, second: RGB) {
  const luminance = (rgb: RGB) =>
    rgb
      .map((value) => {
        const channel = value / 255
        return channel <= 0.04045
          ? channel / 12.92
          : ((channel + 0.055) / 1.055) ** 2.4
      })
      .reduce(
        (sum, channel, index) =>
          sum + channel * [0.2126, 0.7152, 0.0722][index]!,
        0,
      )
  const values = [luminance(first), luminance(second)].sort((a, b) => b - a)
  return (values[0]! + 0.05) / (values[1]! + 0.05)
}

test('measures incomplete contrast cases at their worst token backgrounds', async ({
  page,
}, testInfo) => {
  const evidence = []
  for (const theme of ['dark', 'light']) {
    if (theme === 'dark') await page.goto('/')
    else
      await page.getByRole('button', { name: 'Switch to light theme' }).click()
    await expect(page.locator('html')).toHaveClass(theme)
    const colors = await page.evaluate(() => {
      const css = getComputedStyle(document.documentElement)
      return Object.fromEntries(
        [
          'text',
          'muted',
          'accent',
          'page',
          'surface',
          'secondary',
          'gradient-start',
          'gradient-end',
          'primary-start',
          'primary-end',
          'field-outline',
        ].map((token) => [
          token,
          css.getPropertyValue('--portfolio-' + token).trim(),
        ]),
      )
    })
    colors.white = '#ffffff'
    const pairs = [
      ['Hero headline', ['gradient-start', 'gradient-end'], ['page'], 3],
      ['Primary action', ['white'], ['primary-start', 'primary-end'], 4.5],
      [
        'Dialog heading, résumé headings, text and palette selection',
        ['text'],
        ['page', 'surface', 'secondary'],
        4.5,
      ],
      [
        'Dialog prose, terminal transcript, badges, fact dates and field hints',
        ['muted'],
        ['page', 'surface', 'secondary'],
        4.5,
      ],
      [
        'Case and career links, terminal links, timeline nodes, dates and badges using accent',
        ['accent'],
        ['page', 'surface', 'secondary'],
        4.5,
      ],
      [
        'Focus rings and selected palette outline',
        ['accent'],
        ['page', 'surface', 'secondary'],
        3,
      ],
      ['Field outline', ['field-outline'], ['page', 'surface', 'secondary'], 3],
    ] as const
    const measured = pairs.map(([group, foregrounds, backgrounds, minimum]) => {
      const samples = foregrounds.flatMap((foreground) =>
        backgrounds.map((background) => ({
          foreground: colors[foreground]!,
          background: colors[background]!,
          ratio: contrast(rgb(colors[foreground]!), rgb(colors[background]!)),
        })),
      )
      const worst = samples.sort(
        (first, second) => first.ratio - second.ratio,
      )[0]!
      expect
        .soft(worst.ratio, `${group} (${theme})`)
        .toBeGreaterThanOrEqual(minimum)
      return { group, minimum, ...worst }
    })

    const art = []
    const stack = page.locator('.platform-stack')
    const buttons = stack.getByRole('button')
    for (const index of [-1, 0, 1, 2, 3]) {
      if (index === 0)
        await page.getByRole('link', { name: 'LinkedIn' }).first().focus()
      if (index >= 0) {
        await page.keyboard.press('Tab')
        await expect(buttons.nth(index)).toBeFocused()
        await expect(buttons.nth(index)).toHaveCSS('outline-style', 'solid')
      }
      const spans = stack.locator('.stack-level:visible, .stack-title:visible')
      await expect(spans).toHaveCount(8)
      const textElements = stack.locator(
        '.stack-level:visible, .stack-title:visible, .stack-preview:visible',
      )
      const labels = await textElements.evaluateAll((elements) =>
        elements.map((element) => {
          const text = document.createRange()
          text.selectNodeContents(element)
          return {
            label: element.textContent?.trim(),
            foreground: getComputedStyle(element)
              .color.match(/\d+/g)!
              .slice(0, 3)
              .map(Number),
            areas: [...text.getClientRects()].map(
              ({ x, y, width, height }) => ({
                x: x + scrollX,
                y: y + scrollY,
                width,
                height,
              }),
            ),
          }
        }),
      )
      if (index >= 0 && (page.viewportSize()?.width ?? 0) > 1080) {
        expect(labels).toHaveLength(9)
      }
      const screenshot = await textElements
        .evaluateAll((elements) => {
          for (const element of elements as HTMLElement[]) {
            element.style.color = 'transparent'
            element.style.textShadow = 'none'
            element.style.textDecorationColor = 'transparent'
          }
        })
        .then(() =>
          page.screenshot({
            scale: 'css',
            fullPage: true,
            animations: 'disabled',
          }),
        )
        .finally(() =>
          textElements.evaluateAll((elements) => {
            for (const element of elements as HTMLElement[]) {
              element.style.removeProperty('color')
              element.style.removeProperty('text-shadow')
              element.style.removeProperty('text-decoration-color')
            }
          }),
        )
      const backgrounds = await page.evaluate(
        async ({ image, labels }) => {
          const blob = new Blob(
            [
              Uint8Array.from(atob(image), (character) =>
                character.charCodeAt(0),
              ),
            ],
            { type: 'image/png' },
          )
          const bitmap = await createImageBitmap(blob)
          const canvas = new OffscreenCanvas(bitmap.width, bitmap.height)
          const context = canvas.getContext('2d')!
          context.drawImage(bitmap, 0, 0)
          return labels.map(({ label, foreground, areas }) => ({
            label,
            foreground,
            pixels: areas.flatMap(({ x, y, width, height }) =>
              Array.from(
                context.getImageData(
                  Math.floor(x),
                  Math.floor(y),
                  Math.ceil(width),
                  Math.ceil(height),
                ).data,
              ),
            ),
          }))
        },
        { image: screenshot.toString('base64'), labels },
      )
      for (const { label, foreground, pixels } of backgrounds) {
        expect(pixels.length).toBeGreaterThan(0)
        let worst = {
          ratio: Number.POSITIVE_INFINITY,
          background: [0, 0, 0] as RGB,
        }
        for (let index = 0; index < pixels.length; index += 4) {
          const background = pixels.slice(index, index + 3) as RGB
          const ratio = contrast(foreground as RGB, background)
          if (ratio < worst.ratio) worst = { ratio, background }
        }
        expect
          .soft(
            worst.ratio,
            `${label} artwork (${theme}, focused index=${index})`,
          )
          .toBeGreaterThanOrEqual(4.5)
        art.push({ label, foreground, focusedIndex: index, ...worst })
      }
    }
    await buttons.last().blur()
    evidence.push({ theme, viewport: page.viewportSize(), measured, art })
  }
  await writeFile(
    testInfo.outputPath('contrast.json'),
    JSON.stringify(evidence, null, 2),
  )
})
