import { expect, test } from '@playwright/test'
import fixture from '../unit/fixtures/background-routes.json' with { type: 'json' }

const paths = (ids: string[], family: 'experience' | 'education') =>
  ids.map((id) => `/${family}/${id}/`)

test('serves the reviewed routes and relationships without JavaScript', async ({
  browser,
  baseURL,
}) => {
  const page = await browser.newPage({ baseURL, javaScriptEnabled: false })
  try {
    await page.goto('/')
    const experience = page.getByRole('region', {
      name: 'Experience',
      exact: true,
    })
    const rows = experience.locator('.profile-rows > li')
    await expect(rows).toHaveCount(3)
    for (const [index, ids] of fixture.homeRows.entries()) {
      const row = rows.nth(index)
      const links = row.getByRole('link')
      await expect(links).toHaveCount(ids.length)
      expect(
        await links.evaluateAll((elements) =>
          elements.map((link) => link.getAttribute('href')),
        ),
      ).toEqual(paths(ids, 'experience'))
    }
    await expect(rows.last().getByRole('link')).toHaveText([
      'Backend Software Engineer (2024 – 2026)',
      'Associate Backend Software Engineer (2022 – 2024)',
    ])
    await expect(
      experience.getByRole('link', { name: 'View full experience' }),
    ).toHaveAttribute('href', '/experience/')
    const education = page.getByRole('region', {
      name: 'Education',
      exact: true,
    })
    await expect(
      education.getByRole('link', { name: 'Explore my GitOps thesis' }),
    ).toHaveAttribute('href', '/projects/multicloud-gitops/')
    await expect(
      education.getByRole('link', { name: 'View all education' }),
    ).toHaveAttribute('href', '/education/')

    for (const entry of fixture.pages) {
      expect((await page.goto(entry.path))?.status()).toBe(200)
      const main = page.getByRole('main')
      await expect(main.getByRole('heading', { level: 1 })).toBeVisible()
      await expect(main.getByRole('link').first()).toHaveAttribute(
        'href',
        entry.back,
      )
      const family = entry.path.startsWith('/experience/')
        ? 'experience'
        : 'education'
      if (entry.entries) {
        const links = main.locator('ol a')
        expect(
          await links.evaluateAll((elements) =>
            elements.map((link) => link.getAttribute('href')),
          ),
        ).toEqual(paths(entry.entries, family))
      } else {
        const directions = main.getByRole('navigation', {
          name: family === 'experience' ? 'Adjacent roles' : 'Adjacent degrees',
        })
        for (const [label, id] of [
          ['Newer', entry.newer],
          ['Older', entry.older],
        ] as const) {
          const link = directions.getByRole('link', {
            name: new RegExp(`^${label}`, 'i'),
          })
          if (id)
            await expect(link).toHaveAttribute('href', paths([id], family)[0]!)
          else await expect(link).toHaveCount(0)
        }

        const projects = main.locator('a[href^="/projects/"]')
        const expected = entry.independent ?? entry.academic ?? []
        expect(
          await projects.evaluateAll((elements) =>
            elements.map((link) => link.getAttribute('href')),
          ),
        ).toEqual(expected.map((slug) => `/projects/${slug}/`))
        if (entry.independent)
          await expect(
            projects.first().locator('xpath=ancestor::section'),
          ).toContainText('Related independent work')
      }
    }

    await page.goto('/projects/multicloud-gitops/')
    await expect(
      page.getByRole('main').locator('a[href="/education/devops-masters/"]'),
    ).toHaveCount(1)
    const sitemap = await (await page.request.get('/sitemap.xml')).text()
    const locs = Array.from(
      sitemap.matchAll(/<loc>(.*?)<\/loc>/g),
      (match) => match[1],
    )
    expect(locs).toHaveLength(fixture.expectedPageCount)
    expect(new Set(locs).size).toBe(fixture.expectedPageCount)
    expect(locs).toEqual(
      expect.arrayContaining(
        fixture.pages.map(({ path }) => 'https://alvarorg.com' + path),
      ),
    )

    for (const path of fixture.negativeCases) {
      expect((await page.goto(path))?.status()).toBe(404)
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(
        'Page not found',
      )
    }
  } finally {
    await page.close()
  }
})

test('focuses catalog, role, degree and section destinations through history and keyboard', async ({
  page,
  context,
  isMobile,
}) => {
  await page.goto('/experience/')
  const heading = page.getByRole('heading', { level: 1 })
  const nav = page.locator('#primary-navigation')
  const experience = nav.getByRole('link', {
    name: 'Experience',
    includeHidden: true,
  })
  const education = nav.getByRole('link', {
    name: 'Education',
    includeHidden: true,
  })
  await expect(experience).toHaveAttribute('aria-current', 'page')
  await expect(education).toHaveAttribute('href', '/education/')
  await expect(page.locator('.career-employer > h2')).toHaveText([
    'Unicaja',
    'Empathy.co',
  ])
  await expect(page.getByText('Current role', { exact: true })).toHaveCount(1)

  const currentRole = page.getByRole('link', {
    name: 'Software Engineer, Platform & AI Infrastructure',
    exact: true,
  })
  if (!isMobile) {
    const [tab] = await Promise.all([
      context.waitForEvent('page'),
      currentRole.click({ modifiers: ['ControlOrMeta'] }),
    ])
    await expect(tab).toHaveURL('/experience/unicaja-platform-ai/')
    await tab.close()
    await expect(page).toHaveURL('/experience/')
  }
  await currentRole.press('Enter')
  await expect(heading).toBeFocused()
  await expect(experience).toHaveAttribute('aria-current', 'page')
  await page.getByRole('link', { name: /^Older role/ }).press('Enter')
  await expect(heading).toHaveText('Platform Engineer')
  await expect(heading).toBeFocused()
  await expect(page.getByRole('main').locator('.editorial-period')).toHaveText(
    '2026',
  )
  await page.goBack()
  await expect(heading).toHaveText(
    'Software Engineer, Platform & AI Infrastructure',
  )
  await page.goForward()
  await expect(heading).toHaveText('Platform Engineer')
  expect((await page.reload())?.status()).toBe(200)

  await page.getByRole('link', { name: 'All experience' }).click()
  await expect(heading).toBeFocused()
  await page.getByRole('link', { name: 'Back to homepage' }).click()
  await expect(page).toHaveURL('/#experience')
  await expect(page.locator('#experience')).toBeFocused()
  await expect(page.locator('#experience-heading')).toBeInViewport()
  await expect(experience).toHaveAttribute('aria-current', 'location')
  await expect(education).toHaveAttribute('href', '#education')
  await page.getByRole('link', { name: 'View all education' }).click()
  await expect(heading).toBeFocused()
  await expect(education).toHaveAttribute('aria-current', 'page')
  await page
    .getByRole('link', { name: 'Master’s in DevOps Engineering' })
    .click()
  await expect(heading).toHaveText('Master’s in DevOps Engineering')
  await expect(heading).toBeFocused()
  await page.getByRole('link', { name: /^Older degree/ }).click()
  await expect(heading).toHaveText('Bachelor’s in Software Engineering')
  await expect(heading).toBeFocused()
  await expect(page.getByRole('main')).toContainText(
    'MowerCare is a separate application for service teams.',
  )
  await page.getByRole('link', { name: 'All education' }).click()
  await page.getByRole('link', { name: 'Back to homepage' }).click()
  await expect(page.locator('#education')).toBeFocused()
  await expect(page.locator('#education-heading')).toBeInViewport()
})

test('opens catalog and detail results from Quick Access, terminal and résumé preview', async ({
  page,
}) => {
  await page.goto('/')
  const dialog = page.getByRole('dialog')
  const heading = page.getByRole('heading', { level: 1 })
  await page.getByRole('button', { name: 'Quick access' }).click()
  const search = dialog.getByRole('combobox')
  await search.fill('Empathy')
  await expect(
    dialog.getByRole('group', { name: 'Roles' }).getByRole('option'),
  ).toHaveCount(3)
  await search.fill('Education')
  await expect(
    dialog.getByRole('option', { name: 'Education', exact: true }),
  ).toHaveAttribute('href', '/education/')
  await search.fill('UNIR')
  await search.press('Enter')
  await expect(heading).toHaveText('Master’s in DevOps Engineering')
  await expect(heading).toBeFocused()
  await page.goBack()
  await expect(dialog).toHaveCount(0)
  await page.goForward()
  await expect(heading).toHaveText('Master’s in DevOps Engineering')
  await page
    .getByRole('banner')
    .getByRole('button', { name: 'Open terminal' })
    .click()
  const command = dialog.getByRole('textbox')
  for (const [alias, title, period] of [
    [
      'experience',
      'Associate Backend Software Engineer',
      'Empathy.co · 2022 – 2024',
    ],
    [
      'education',
      'Bachelor’s in Software Engineering',
      'Universidad de Oviedo · 2019 – 2023',
    ],
  ]) {
    await command.fill(`kubectl get ${alias}`)
    await command.press('Enter')
    await expect(
      dialog.getByRole('link', { name: title, exact: true }),
    ).toBeVisible()
    await expect(dialog.getByRole('status')).toContainText(period)
  }
  await dialog
    .getByRole('link', {
      name: 'Associate Backend Software Engineer',
      exact: true,
    })
    .click()
  await expect(heading).toHaveText('Associate Backend Software Engineer')
  await expect(heading).toBeFocused()

  await page.goto('/')
  await page.getByRole('link', { name: 'Résumé', exact: true }).click()
  const rolesAndDegrees = dialog.locator(
    'a[href^="/experience/"], a[href^="/education/"]',
  )
  await expect(rolesAndDegrees).toHaveCount(6)
  await dialog
    .getByRole('link', {
      name: 'Bachelor’s in Software Engineering',
      exact: true,
    })
    .click()
  await expect(heading).toBeFocused()
  await page.goto('/resume/')
  await expect(
    page.locator(
      'main a[href^="/experience/"]:visible, main a[href^="/education/"]:visible',
    ),
  ).toHaveCount(6)
  await page.emulateMedia({ media: 'print' })
  await expect(
    page.locator(
      'main a[href^="https://alvarorg.com/experience/"]:visible, main a[href^="https://alvarorg.com/education/"]:visible',
    ),
  ).toHaveCount(6)
})

test('shows a focus ring and keeps the timeline readable in forced colors', async ({
  page,
}) => {
  await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 320, height: 844 })
  await page.goto('/experience/')
  const back = page.getByRole('link', { name: 'Back to homepage' })
  await back.focus()
  await page.keyboard.press('Tab')
  const role = page.getByRole('link', {
    name: 'Software Engineer, Platform & AI Infrastructure',
  })
  await expect(role).toBeFocused()
  await expect(role).toHaveCSS('outline-style', 'solid')
  await expect(role).toBeInViewport()
  await expect(page.getByText('Current role', { exact: true })).toBeVisible()
  await role.press('Enter')
  await expect(page.getByRole('heading', { level: 1 })).toBeFocused()
})
