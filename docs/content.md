# Content model

The English portfolio lives in [`content/en/portfolio.json`](../content/en/portfolio.json). [`shared/content/schema.ts`](../shared/content/schema.ts) validates the canonical records. [`shared/content/views.ts`](../shared/content/views.ts) selects typed data for the homepage, catalog, résumé and shared identity.

## Career facts

Update an employer name in `employers` and refer to it by ID from experience records. Update titles, dates, and highlights on the corresponding role. The profile points to the one open-ended role. Its employer appears in the homepage and résumé introductions. The homepage groups the two Empathy backend roles by ID and takes their combined dates from those records. Each link keeps its own period. The experience catalog and résumé list each role individually. The homepage-specific title treatment and compact backend copy live in [`homepage.json`](../content/en/homepage.json).

Use `YYYY` or `YYYY-MM` according to the source’s precision. Use `null` for the one current role. Supply known issuers and degree dates, and leave credential verification links and language levels absent until confirmed. The website and PDF share the résumé component. Regenerate after changing any published fact.

## Experience and education details

Add a job or degree to `portfolio.json` in newest-first order and add one matching ID to [background.json](../content/en/background.json). Keep the ID stable because it determines the canonical URL under `/experience/` or `/education/`. Canonical records supply titles, employers, institutions, technologies and dates. The background file supplies the list summary and longer first-person copy. Role details need two or three responsibilities and an engineering example. Degree details need focus areas, the final project narrative and a takeaway. Use plain text and confirm claims with the owner before publication.

Use `independentWork` to point from a role detail to an existing project slug, including non-featured projects. Write a short context that identifies it as personal work. Leave the field absent or empty when no independent project illustrates the subject. Keep employer incidents, systems, metrics and links private.

Use a degree’s canonical `projectSlugs` to link a documented academic project. This relationship also generates the case-study backlink. The master’s references the shared AWS/Azure demonstration. The bachelor’s has its own mower project narrative and has no project slug. MowerCare is a separate application. The build rejects missing or duplicate details, unknown references and invalid dates. Adding a validated record updates the detail loader, navigation and sitemap. Review the compact homepage and the one-page PDF when adding records.

## About page

Edit the first-person story and sharing description in [about.json](../content/en/about.json). The two homepage paragraphs come from `profile.about` in the canonical manifest. The About page takes its name, location, portrait and contact links from the same profile.

Update the current-work paragraphs and `current.roleId` together if the role changes. The build checks that the ID matches the profile’s open-ended role. Homelab examples link to repository-backed case studies from the full catalog, including projects outside the featured grid. Use each slug once. Titles and paths come from the manifest, while the story supplies the questions and answers. Keep independent work separate from employer examples and confirm first-person observations with the owner.

## Project manifest

The launch schema requires six entries and exactly three distinct featured ranks. Featured projects appear in rank order, followed by the remaining entries in display order. To swap a featured project, move its rank to the new entry. Keep slugs, artwork keys, and display orders unique. Set the artwork key to the slug and supply `public/images/projects/<slug>.svg`. See [the design guide](design.md) for illustration dimensions and provenance.

Set `source.kind` according to the GitHub destination. Repository sources include an owner and repository, and the thesis uses an organization source. Use a degree’s `projectSlugs` to reference its academic project in the manifest. Internal project paths are derived from slugs. Keep verified technologies and project status editorial. A project can omit its maintenance status when evidence is inconclusive.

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

| Marker | Dialog title                   | Technologies                                             | Primary destination                |
| ------ | ------------------------------ | -------------------------------------------------------- | ---------------------------------- |
| L3     | Developer Platform             | GitHub, GitHub Actions, Argo CD, Sonar, JFrog, Backstage | `/projects/multicloud-gitops/`     |
| L2     | AI Infrastructure              | vLLM, LiteLLM, GPUs                                      | `/experience/unicaja-platform-ai/` |
| L1     | Infrastructure & Observability | Kubernetes, Terraform, Prometheus, Grafana               | `/projects/local-pvc-exporter/`    |
| L0     | Cloud & Bare Metal             | AWS, Google Cloud (GCP), Bare metal                      | `/experience/`                     |

Project destinations use validated slugs. The AI layer resolves a role ID and the base layer opens the experience catalog. A contribution destination is valid only when it references a published record. The dialog moves focus to the selected local destination.

Project previews are a small projection of the validated project cards and source links. Quick Access indexes catalog technologies, role titles and employers, degree titles and institutions, and earned credentials. Its About me action uses short search aliases. The terminal reads project cards and the résumé view for roles, degrees, skills and earned credentials. Both `whoami` and `about` show the same short profile and story link. Long-form About, project, role and degree copy stays in route-specific modules. Internal résumé links use local paths on screen and canonical public URLs in the printed document.

## Certifications and Kubestronaut

Add each earned credential to `certifications` in [portfolio.json](../content/en/portfolio.json). Give it a unique lowercase ID, a unique uppercase code, the official title and issuer, the original `YYYY` or `YYYY-MM` award date, and an approved official program URL. The ID determines its public detail URL. Associate existing projects through `projectSlugs` and add a summary or detail copy when available. Credentials from other providers follow the same model. Add a reviewed public HTTPS hostname to the allowlist if the provider needs one. Only IDs in the effective Kubestronaut rule affect its progress.

Add an optional `badgePath` under `/images/certifications/` and document the source and terms in [Design](design.md#certification-marks-and-roadmap). The build validates the local file and its static SVG geometry and paint. Leave `verificationUrl` absent unless the owner confirms the canonical public Credly credential URL in the form `https://www.credly.com/badges/<uuid>/public_url`. Link to that published credential directly. [Linux Foundation digital badge guide](https://training.linuxfoundation.org/badges-2/)

Use an optional `certificatePath` under `/documents/certifications/` to publish a PDF the owner has explicitly approved for public viewing. Review the document and its metadata for information the owner wants to keep private, including credential IDs. CKAD links to the original owner-approved certificate PDF.

Supply `validFrom` and `validThrough` only from confirmed records. Use exact `YYYY-MM-DD` dates, with the last day inclusive. On renewal update that range on the existing record and preserve the original earned date. CKAD displays its earned year of 2026. Its validity range starts on the certificate’s February 24, 2026 completion date and ends on the February 24, 2028 expiry recorded for the credential.

Edit [kubestronaut.json](../content/en/kubestronaut.json) for the learning order, focus and dated policy. When a milestone is earned, add the award, remove its duplicated milestone title and program URL, and choose a new `studyFocus` or omit it. Keep the first rule undated. For a policy change append an inclusive `effectiveFrom` day and the complete required ID set. Update `requirementsReviewedOn` after reviewing the sources. The site uses UTC dates, counts awarded credentials separately from confirmed active credentials, and leaves recognition to CNCF. [Kubestronaut program](https://www.cncf.io/training/kubestronaut/) · [CNCF requirements and expiry FAQ](https://www.cncf.io/training/kubestronaut/kubestronaut-faq/)
