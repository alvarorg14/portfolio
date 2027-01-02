# Production readiness

The generated website is a directory of static files. The release design uses the validated editorial routes and site origin for canonical links, sharing metadata, structured data, robots and sitemap. The generated 404 document has its own title, noindex directive and native recovery links. An HTTP host must serve it with a 404 for missing navigation requests. There is no 200 fallback document.

## Refresh public GitHub facts

Run `pnpm github:sync --dry-run` to check GitHub without writing. Run `pnpm github:sync` to update the checked-in snapshot or add `--output .artifacts/snapshot-candidate/github.snapshot.json` to stage a candidate. The command can read public repositories without a token when rate limits allow. For an authenticated run, pass an authorized read-only credential in `PORTFOLIO_GITHUB_TOKEN` to that command alone.

The allowlist covers five repositories. The thesis uses its organization link, and the contribution allowlist is empty. A normal refresh makes ten requests, one repository and one latest release request for each repository. It makes zero contribution PR requests. The strict version 2 snapshot requires a `contributions` array, even when it is empty. Phase 1G migrated the snapshot offline and retained the five repository records and `snapshotAt` as recorded.

The snapshot records the date of the last data change. A successful no-change run preserves the file byte for byte. The optional ignored ETag cache binds validators to the accepted snapshot digest and approved paths, so pre-migration caches are ignored. A disappearing release, mismatched identity or merge record, malformed response or exhausted retry aborts the update. Inspect the reported endpoint and ask the owner to resolve a factual discrepancy before refreshing again. Before restoring a contribution, review its identity in code and update the matching [editorial and snapshot records](content.md#external-contributions).

If the committed snapshot needs recovery, start a branch from current main, restore a verified version 2 file with `git restore --source=<known-good-commit> -- data/github.snapshot.json`, then run `pnpm check` and submit the single-file change for review.

The maintenance workflow runs Mondays at 05:17 UTC and supports manual dispatch on the trusted default branch. The candidate job has contents read and uses the workflow token for its isolated fetch. It validates proposed bytes through schema fixtures, content loading, generation and distribution verification. A separate job has contents write and pull requests write. It checks the origin, event, base and candidate checksum, then creates or updates the dedicated `automation/github-snapshot` branch using a Git lease and verifies the single-file diff. An unchanged candidate ends the run before publication. The workflow token may require a maintainer to approve PR checks. Restrictive repository policy can prevent automated publication.

If the run reports **Manual PR required**, download the candidate artifact and check the recorded base against current main. Regenerate candidates from before the migration on current main. Dispatch again if main advanced. From a branch at the recorded base run these commands, substituting the downloaded directory.

```sh
(cd <candidate-directory> && sha256sum --check github.snapshot.sha256)
node scripts/snapshot-candidate.ts verify <candidate-directory> "$(git rev-parse HEAD)"
cp <candidate-directory>/github.snapshot.json data/github.snapshot.json
git diff --name-only
pnpm check
```

Submit a review containing only `data/github.snapshot.json`. After Phase 1E merges, the first owner-authorized manual dispatch should report an unchanged snapshot or produce a validated single-file proposal. If publishing is restricted, review the candidate artifact and manual fallback. The workflow has no deployment credentials.

## Static response policy

The generator derives CSP hashes from the final HTML, then writes `_headers` and records those exact bytes in the file manifest. The loopback server reads the same rules in preview, distribution validation, Playwright and Lighthouse. It serves gzip for compressible bodies, preserves query strings on trailing-slash redirects, returns branded HTML for missing navigation and gives missing scripts and images a 404 response.

The CSP permits same-origin code, CSS, fonts, images and connections. It hashes Nuxt’s bootstrap and inline styles and disallows inline event handlers, objects, forms, framing and base overrides. Data images are limited to the image directive for local CSS assets. Nuxt Icon’s SVG renderer emits an empty style attribute. The style-attribute directive authorizes only the SHA-256 of the empty string through its style-scoped hash keyword. Report-only and enforced browser runs record policy events locally. The policy has no reporting service.

The file lists exact hashed Nuxt JS and CSS paths for year-long immutable caching. Stable files revalidate and missing paths receive no-store in the local server. If the header budget runs out, remaining paths use the host’s conservative revalidation default. The [deployment runbook](deployment.md) covers real-edge checks for effective headers, cache behavior, redirects and 404 responses, as well as stale-chunk recovery and rollback.

## Review and release evidence

`pnpm check` generates once, verifies distribution files, runs browser, accessibility, visual and CSP checks, enforces Lighthouse budgets, and verifies an archive round trip. Run `pnpm test:performance` to reproduce the audits independently. The reports and summaries in `.artifacts/performance/` cover the homepage, About, a project detail, the certifications catalog, an earned credential detail when one exists, a role and a degree. Chunk checks use article-only text to confirm the homepage defers those modules. The About story is also checked against the initial homepage HTML and payload. The current sitemap has twenty canonical pages. The comparison command accepts an exact Phase 1D public directory with `pnpm test:performance --baseline <public-directory>`. Both serve representative gzip and measure the cold homepage through network idle plus 750 ms. Lighthouse is measured separately from real-user performance.

`pnpm test:visual` compares 1348 × 925 and 390 × 844 Chromium screenshots at DPR 1 in dark and light on Ubuntu 24.04. It waits for local fonts and decoded images and disables animation. Only the changing star count, release tag/date and snapshot date are visually hidden in the case-study screenshot. The exact data is asserted against raw HTML. The baseline uses zero changed pixels above Playwright’s default perceptual threshold. A changed layout, such as a new release appearing or wrapping to another line, warrants review. For an intentional baseline change, run `pnpm test:visual --update-snapshots` in the matching Linux environment and inspect the proposed PNG changes before committing. CI retains actual, expected and diff images on failure. About, the experience and education indexes, the Unicaja role and the master’s degree have committed baselines in both themes and viewports. The content review artifact also captures all six career and education detail pages.

The axe and contrast artifacts record page or dialog state, theme, viewport and incomplete selectors. The contrast audit samples the rendered backgrounds behind the four stack numbers and titles, including focused labels and the desktop technology preview. Review the four expanded dialogs, the narrowed legend, both themes and the generated social card at `.output/public/images/social.png`. Browser tests exercise real pointer and touch input across decks, sloping shoulders, front edges and gaps. They also cover keyboard focus and restoration, forced colors, reduced motion, narrow and zoomed viewports, and script-free rendering. Physical-device touch and screen-reader testing require a manual pass.

`pnpm package:dist` verifies an archive of the exact public directory contents, including `_headers`. It validates archive paths and inventory before extracting, rehashes the extracted files in a clean directory, and smoke-tests the result. The public directory has no release metadata. The archive, sorted manifest, archive digest and provenance sit in `.artifacts/release/`. PR builds exercise the same packaging and smoke tests. Only successful pushes to the trusted main ref upload the `trusted-static-portfolio` artifact. Review it as CI evidence after merge. Cloudflare Workers Builds publishes its independent build from the same Git commit.

## Certification policy changes

Before release verify the current requirements and recorded review date. The projection uses five certifications through February 14, 2027. On February 15 it adds CKNE. JavaScript updates the existing static snapshot at UTC midnight and when the page becomes visible. Generated HTML includes the date and the catalog explains both requirement sets in a native disclosure. [CNCF requirements and expiry FAQ](https://www.cncf.io/training/kubestronaut/kubestronaut-faq/)

Plan a normal rebuild around rule and validity changes to refresh the script-free snapshot. On the first build after a cutoff, review the raw HTML and compare it with the hydrated homepage and catalog. Verify the earned and active counts independently. Check the catalog, journey fragment and each published credential in the branch preview, including its response status, noindex header, local mark, branded 404 and the current one-page PDF. The production sitemap lists the catalog and earned detail URLs. Fragments and planned credentials have no sitemap entries.
