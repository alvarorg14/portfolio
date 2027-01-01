# Content model

The English portfolio lives in [`content/en/portfolio.json`](../content/en/portfolio.json). [`shared/content/schema.ts`](../shared/content/schema.ts) validates the canonical records. [`shared/content/views.ts`](../shared/content/views.ts) selects typed data for the homepage, catalog, résumé and shared identity.

## Career facts

Update an employer name in `employers` and refer to it by ID from experience records. Update titles, dates, and highlights on the corresponding role. The profile points to the one open-ended role. Its employer appears in the homepage and résumé introductions. The homepage groups the two Empathy backend roles by ID and takes their combined dates from those records. The résumé lists the four roles individually. The homepage-specific title treatment and compact backend copy live in [`homepage.json`](../content/en/homepage.json).

Use `YYYY` or `YYYY-MM` according to the source’s precision. Use `null` for the one current role. Supply known issuers and degree dates, and leave credential verification links and language levels absent until confirmed. The LiteLLM record includes the public PR, co-author attribution and the merge commit. The website and PDF share the résumé component. Regenerate after changing any published fact.

## Project manifest

The launch schema requires six entries and exactly three distinct featured ranks. Featured projects appear in rank order, followed by the remaining entries in display order. To swap a featured project, move its rank to the new entry. Keep slugs, artwork keys, and display orders unique. Set the artwork key to the slug and supply `public/images/projects/<slug>.svg`. See [the design guide](design.md) for illustration dimensions and provenance.

Set `source.kind` according to the GitHub destination. Repository sources include an owner and repository, and the thesis uses an organization source. Use education or experience `projectSlugs` to reference any entry in the manifest. Internal project paths are derived from slugs. Keep verified technologies and project status editorial. A project can omit its maintenance status when evidence is inconclusive.

## Case-study files

Create one `content/en/projects/<slug>.md` file per manifest entry. The case-study title, summary, technologies, primary source and status come from the manifest. Use these exact level-two headings once each.

1. Overview
2. Problem
3. My role
4. Solution
5. Decision
6. Trade-off
7. Limitations
8. Evidence

Use prose paragraphs separated by blank lines and inline `[label](destination)` links. Under Evidence, put one descriptive public HTTPS link on each line with a `- ` prefix. Include at least one source in addition to the manifest’s main link. The build compiles this Markdown subset into text and links rendered by Vue. HTML, images, code blocks, executable components, unapproved destinations and traversal cause validation errors. Inline internal links must use a known root-relative path and, when present, a known anchor. Evidence links use the same approved HTTPS policy as structured content.

Run `pnpm content:check` to check references, Markdown and local assets. File and section names identify Markdown errors. Review external sources during editing. Builds use the checked-in records, and require a valid checked-in GitHub snapshot. Repository facts appear on detail pages. The [snapshot workflow](production-readiness.md#refresh-public-github-facts) maintains them separately from editorial status and project summaries.

## Interaction content

Edit the three platform layer notes in [layers.json](../content/en/layers.json). Keep the markers `l0`, `l1` and `l2` aligned with the supplied artwork. Each note has a title, narrative, technologies and action label. Use a typed project slug or public contribution ID for the destination. Content validation checks the reference and the build derives its link from the corresponding record.

Project previews are a small projection of the validated project cards and source links. Quick access indexes all catalog technologies, and the terminal reads project cards and the existing résumé view for roles, skills and earned credentials. The six article bodies stay in their individual case-study modules. Internal résumé links use local paths on screen and canonical public URLs in the printed document.
