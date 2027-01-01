import axe from 'axe-core'
import type { Page } from '@playwright/test'

declare global {
  interface Window {
    axe: Pick<typeof axe, 'run'>
  }
}

export async function scanAxe(page: Page, selector?: string) {
  await page.evaluate(axe.source)
  const result = await page.evaluate((target) => {
    const options = {
      runOnly: {
        type: 'tag' as const,
        values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'],
      },
    }
    return target ? window.axe.run(target, options) : window.axe.run(options)
  }, selector)
  return {
    ...result,
    incomplete: result.incomplete.map(({ id, description, nodes }) => ({
      id,
      description,
      nodes: nodes.map(({ target, failureSummary, any, all, none }) => ({
        selectors: target,
        summary: failureSummary,
        reasons: [...any, ...all, ...none].map(({ message, data }) => ({
          message,
          data,
        })),
      })),
    })),
  }
}
