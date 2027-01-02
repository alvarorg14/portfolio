# Content model

The English portfolio lives in [`content/en/portfolio.json`](../content/en/portfolio.json). [`shared/content/schema.ts`](../shared/content/schema.ts) validates the canonical records. [`shared/content/views.ts`](../shared/content/views.ts) selects typed data for the homepage, catalog, résumé and shared identity.

## Career facts

Update an employer name in `employers` and refer to it by ID from experience records. Update titles, dates, and highlights on the corresponding role. The profile points to the one open-ended role. Its employer appears in the homepage and résumé introductions. The homepage groups the two Empathy backend roles by ID and takes their combined dates from those records. The résumé lists the four roles individually. The homepage-specific title treatment and compact backend copy live in [`homepage.json`](../content/en/homepage.json).

Use `YYYY` or `YYYY-MM` according to the source’s precision. Use `null` for the one current role. Supply known issuers and degree dates, and leave credential verification links and language levels absent until confirmed. The website and PDF share the résumé component. Regenerate after changing any published fact.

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

## External contributions

The editorial `contributions` array is empty. Omitting the key also produces an empty list. The homepage goes directly from Featured projects to Experience, Quick Access omits Open source, and the résumé and PDF show Selected projects.

To publish a contribution again, review the public PR and attribution with the owner. Add its exact identity to the code allowlist and supply its editorial ID, summary, attribution, PR URL and verified merge commit URL. Update the version 2 snapshot in the same change and validate that the editorial and snapshot records match. A populated list restores the homepage section, Quick Access entry and résumé contribution list. See the [snapshot guide](production-readiness.md#refresh-public-github-facts).

## Interaction content

Edit the four platform layer notes in [layers.json](../content/en/layers.json). The schema requires one entry per marker and the build projects them in top-to-bottom order. The optional `shortTitle` is used on the callout. The dialog uses the full numbered title. Technology names retain editorial order in the hover preview and the dialog. The build sends the label and tool names with the homepage and lazy-loads the narrative and action with the existing dialog.

| Marker | Dialog title                   | Technologies                                             | Primary destination             |
| ------ | ------------------------------ | -------------------------------------------------------- | ------------------------------- |
| L3     | Developer Platform             | GitHub, GitHub Actions, Argo CD, Sonar, JFrog, Backstage | `/projects/multicloud-gitops/`  |
| L2     | AI Infrastructure              | vLLM, LiteLLM, GPUs                                      | `/#experience`                  |
| L1     | Infrastructure & Observability | Kubernetes, Terraform, Prometheus, Grafana               | `/projects/local-pvc-exporter/` |
| L0     | Cloud & Bare Metal             | AWS, Google Cloud (GCP), Bare metal                      | `/#experience`                  |

Project destinations use validated slugs and the Experience destination uses its section ID. A contribution destination is valid only when it references a published record. The dialog moves focus to the selected local destination.

Project previews are a small projection of the validated project cards and source links. Quick access indexes all catalog technologies, and the terminal reads project cards and the existing résumé view for roles, skills and earned credentials. The six article bodies stay in their individual case-study modules. Internal résumé links use local paths on screen and canonical public URLs in the printed document.
