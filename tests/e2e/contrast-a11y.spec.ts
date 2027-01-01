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
        'Case links, terminal links, dates and badges using accent',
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

    const labels = await page
      .locator('.stack-callout:visible > span')
      .evaluateAll((buttons) =>
        buttons.map((button) => {
          const text = document.createRange()
          text.selectNodeContents(button)
          const box = text.getBoundingClientRect()
          const style = (button as HTMLElement).style
          style.color = 'transparent'
          style.textShadow = 'none'
          return {
            label: button.textContent?.trim(),
            x: box.x,
            y: box.y,
            width: box.width,
            height: box.height,
          }
        }),
      )
    const screenshot = await page.screenshot({
      scale: 'css',
      fullPage: true,
      animations: 'disabled',
    })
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
        return labels.map(({ label, x, y, width, height }) => ({
          label,
          pixels: Array.from(
            context.getImageData(
              Math.floor(x),
              Math.floor(y),
              Math.ceil(width),
              Math.ceil(height),
            ).data,
          ),
        }))
      },
      { image: screenshot.toString('base64'), labels },
    )
    expect(backgrounds).toHaveLength(3)
    const art = backgrounds.map(({ label, pixels }) => {
      let worst = {
        ratio: Number.POSITIVE_INFINITY,
        background: [0, 0, 0] as RGB,
      }
      for (let index = 0; index < pixels.length; index += 4) {
        const background = pixels.slice(index, index + 3) as RGB
        const ratio = contrast(rgb(colors.text!), background)
        if (ratio < worst.ratio) worst = { ratio, background }
      }
      expect
        .soft(worst.ratio, `${label} artwork (${theme})`)
        .toBeGreaterThanOrEqual(4.5)
      return { label, foreground: colors.text, ...worst }
    })
    await page
      .locator('.stack-callout:visible > span')
      .evaluateAll((buttons) => {
        for (const button of buttons) {
          const style = (button as HTMLElement).style
          style.removeProperty('color')
          style.removeProperty('text-shadow')
        }
      })
    evidence.push({ theme, viewport: page.viewportSize(), measured, art })
  }
  await writeFile(
    testInfo.outputPath('contrast.json'),
    JSON.stringify(evidence, null, 2),
  )
})
