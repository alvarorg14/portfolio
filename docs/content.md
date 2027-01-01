# Content model

Runtime schemas and inferred types live in [`shared/content/schema.ts`](../shared/content/schema.ts). Import the TypeScript types from the same file so the data model and its validation share a source.

| Schema                       | Contract                                                                                                                        |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Profile                      | Identity, location, headline, current role ID, public links, about paragraphs, local portrait, and languages                    |
| Experience                   | Stable role ID, employer, title, dates, highlights, technologies, and optional project links                                    |
| Education and certifications | Stable IDs, issuers, titles, dates, and optional public destinations                                                            |
| Skills                       | Stable group IDs, display labels, and technologies                                                                              |
| Contribution                 | Attribution and a canonical public GitHub pull request with optional merge-commit evidence                                      |
| Project manifest             | Six entries with unique slugs and display order, three distinct featured ranks, illustration keys, and canonical GitHub sources |
| Case study                   | Nonempty overview, problem, role, solution, decision, trade-off, limitations, and evidence                                      |

The portfolio schema checks that the current role maps to the sole open-ended experience entry and that project references resolve in the manifest. Dates use `YYYY` or `YYYY-MM` as supplied. Date ranges compare at the precision available, so a year-only end can overlap a start in that year. Use `null` for an open-ended range.

Project source URLs distinguish a GitHub repository from an organization. Public link URLs require HTTPS and an approved host. Case-study paths are relative to the locale directory and must match `projects/<slug>.md`.

When adding editorial content, start with English under `content/en/`. Validate the locale's structured portfolio data as a whole, then verify the referenced case-study files and illustration assets. Keep GitHub snapshot data separate from editorial content and use it only as supplementary metadata. The Phase 1A tests exercise the schema using synthetic records.
