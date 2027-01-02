# Cloudflare deployment

GitHub Actions runs **Static portfolio quality gates** on pull requests and pushes to `main`. Cloudflare Workers Builds builds the same source revision independently. The `trusted-static-portfolio` artifact records CI evidence. Cloudflare publishes its own build output.

## Validate locally

The Cloudflare build requires `WORKERS_CI_BRANCH`. Exactly `main` selects production and all other valid branch contexts select Preview. The build validates the checked-in snapshot, prepares Playwright Chromium, runs `pnpm generate` once and checks the resulting files. The manifest stays outside `.output/public`. The Preview header covers HTML and the PDF. Canonical and sharing metadata, absolute PDF annotations, robots and sitemap point to the public site. Navigation and asset links keep the current origin.

```sh
pnpm install --frozen-lockfile --prod=false
pnpm exec cf --version
pnpm exec cf previews deploy --help
pnpm exec cf deploy --help

WORKERS_CI_BRANCH=feature/preview-check pnpm build:cloudflare
pnpm verify:dist --preview
pnpm exec cf previews deploy ./.output/public --preview-name phase-1f-check --dry-run

WORKERS_CI_BRANCH=main pnpm build:cloudflare
pnpm verify:dist
pnpm exec cf deploy ./.output/public --dry-run --no-provision
```

Install Poppler for `verify:dist`. Run the full [development checks](development.md) with all three browser engines. The Preview dry run checks arguments, and the production dry run stages and checks the asset directory. Live URLs, comments, account permissions and edge behavior require the connected integration.

Workers Builds uses Ubuntu 24.04 x86-64. The build installs the browser matched to `@playwright/test` and probes startup before generation. If Ubuntu is missing shared libraries, the build downloads the required packages with APT, extracts them to a temporary directory, reruns the startup probe and passes the library path to generation. This uses the same Chromium and bundled portfolio fonts in both environments and requires no sudo. If package lists were cleared, the build refreshes the official signed Ubuntu indexes in the temporary directory. If Chromium fails, inspect the launch or APT error in the build log and reproduce on Ubuntu 24.04 with the repository pins. Check the browser download, the reported libraries and access to the Ubuntu package mirrors. Keep production publishing disabled until a successful live Preview is verified. [Workers Builds image](https://developers.cloudflare.com/workers/ci-cd/builds/build-image/)

## Prepare GitHub

In the repository's **Settings → Rules → Rulesets**, create or update an active branch rule targeting `main`. Require a pull request before merging, block force pushes and deletion, and keep the bypass list empty. Require **Static portfolio quality gates** from GitHub Actions and require branches to be up to date. Require an independent approval when a second reviewer is available. For a solo maintainer use zero required approvals and review the PR diff before merging. Record the real Cloudflare Preview check name and add it as a required check after validating its reliability. Test required-check behavior for the snapshot branch and fork PRs before enforcing the Preview check. A reviewed fork change can be brought onto a trusted branch for its Preview. [GitHub branch protection](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches)

## Connect the existing Worker

1. Recheck the active account and `portfolio` Worker, current service behavior, active version, traffic split, custom domains and routes, schedules, bindings, alternate URL, and build integrations. Record the previous working version, its configuration and a tested restoration option privately. Stop if the incumbent service still has an unknown purpose or handles unrelated traffic. Confirm the public résumé, title, photo, visual baselines and any published contribution credit with the owner.
2. Ensure the reviewed scripts and config exist on `main`. In **Workers & Pages → portfolio → Settings → Build**, prepare to connect the existing Worker. Connecting can trigger production immediately. For a Preview-first setup use the production dry-run command shown below as the initial production command and confirm it is effective before authorizing a build. If the connection flow cannot guarantee that, wait for the owner's first production authorization before connecting.
3. Under **Domains → Worker URL**, enable **Preview** for `workers.dev` and retain the existing production `workers.dev` endpoint. Keep `alvarorg.com` as the sole production Custom Domain and leave custom-domain Preview traffic disabled. Review existing settings before applying the repository config. Stop if the dashboard offers an irreversible legacy Preview migration and review it with the owner.
4. In the Build connection flow choose **GitHub** and authorize **Cloudflare Workers & Pages** for only `alvarorg14/portfolio`. Select the repository and save the settings below. Use Cloudflare's build authentication scoped for this Worker and its existing Custom Domain. Keep the build variables limited to the required settings. If authentication or trigger reconciliation reports a conflict, verify the existing configuration and scope before retrying.
5. Confirm the saved branch controls, exact commands and host settings. Verify the build log resolves Node `24.24.0`, pnpm `12.31.0` and the installed `cf 1.4.0`. Keep the CLI output visible so Workers Builds can discover both native URLs. [GitHub integration](https://developers.cloudflare.com/workers/ci-cd/builds/git-integration/github-integration/) · [Build settings](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/) · [Preview hosts](https://developers.cloudflare.com/workers/previews/custom-domains/)

| Setting                                                     | Value                                                                  |
| ----------------------------------------------------------- | ---------------------------------------------------------------------- |
| Worker and compatibility date                               | `portfolio`, `2026-07-18`                                              |
| Repository and root directory                               | `alvarorg14/portfolio`, repository root                                |
| Production branch                                           | `main`, automatic production deployment after initial activation       |
| Non-production branches                                     | Preview Builds enabled, native Worker Previews                         |
| Worker URL                                                  | Production and Preview enabled for `workers.dev`                       |
| Custom Domain                                               | `alvarorg.com` for production                                          |
| Build variables                                             | `SKIP_DEPENDENCY_INSTALL=1`                                            |
| Build command                                               | `pnpm install --frozen-lockfile --prod=false && pnpm build:cloudflare` |
| Preview command                                             | `pnpm exec cf previews deploy ./.output/public`                        |
| Initial production command for Preview-first setup          | `pnpm exec cf deploy ./.output/public --dry-run --no-provision`        |
| Production deploy command after first release authorization | `pnpm exec cf deploy ./.output/public --no-provision`                  |
| Build watch paths                                           | All paths                                                              |
| Toolchain                                                   | Node from `.node-version`, pnpm from `packageManager`                  |

If Workers Builds does not recognize the pnpm invocation, use the documented npm invocation with an explicit local binary check and installation disabled. Set the **Preview command** to `test -x ./node_modules/.bin/cf && npx --no-install cf previews deploy ./.output/public`. Verify URL discovery with a new Preview build. [Preview command](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/#preview-command) · [Missing Preview URL](https://developers.cloudflare.com/workers/ci-cd/builds/troubleshoot/#pull-request-comment-shows-no-preview-url)

## Validate the first Preview

1. Push a trusted same-repository branch with a harmless visible change. Open a PR while its Cloudflare build is running. On the exact head commit, check for successful GitHub Actions and Cloudflare statuses. Open the link in Cloudflare's PR comment and verify the branch change. Check that the active production version kept serving the prior content.
2. Push another visible change. Confirm the stable branch URL serves the new revision. Open the earlier immutable Deployment URL and verify it still serves the first revision while retained.
3. Push a second branch and wait for its first successful build **before** opening its PR. Confirm the URLs are distinct and the branch content is isolated. Open the PR without another push and check for a clickable link to that exact SHA. Builds start on pushes, and this late-open comment needs its own live test. If the comment is missing, verify GitHub App access, the build log, Preview host and CLI invocation. A follow-up push to an open PR can diagnose the native path. Record a reproducible late-open gap for separate owner review.
4. Cause a harmless build failure on a test branch and verify a failed check on its exact SHA. An older successful link may remain visible. Close the test PR without merging and verify production still serves its earlier version.
5. On the healthy Preview complete the smoke checks below. Compare the downloaded PDF, social image and rendered fonts with CI. Confirm the résumé has one A4 page with the expected selectable text and canonical annotations. Use `pdfinfo`, `pdftotext`, `pdfinfo -url` and a PDF viewer to check the actual download.

Preview URLs are public unless protected with Cloudflare Access. The indexing header controls crawlers. Keep source and build variables public-safe, limit who can push trusted branches and keep production bindings and secrets out of Previews. Closing a PR can leave its Preview available. Cloudflare retains up to 100 Previews per Worker on Free or 500 on Paid, and up to 100 deployments per Preview. It evicts the least recently deployed Preview or oldest deployment when the applicable limit is reached. To remove an obsolete Preview, select it in the Worker's Preview dropdown and use its delete action if available. The authorized CLI equivalent is `pnpm exec cf previews delete <preview-name> --worker portfolio`. [Worker Previews limits](https://developers.cloudflare.com/workers/previews/#limits) · [Preview deletion](https://developers.cloudflare.com/api/previews/methods/delete/)

## Validate the first production deployment

1. After the Preview timing, branch update, Chromium and edge checks pass, obtain first cutover approval. On `portfolio`, save the normal production deploy command. Merge a reviewed green PR into protected `main`. If setup occurred after an earlier merge, use a new reviewed merge. Workers Builds reacts to the new push.
2. In **Deployments → View Build History**, match the successful production build to the merge SHA and verify its version is active. Run the smoke checks below against `https://alvarorg.com`. Record the SHA, build, active version and smoke results in the private release record.
3. Check GitHub Actions for the same `main` revision and retain the trusted archive as CI evidence. Cloudflare may publish before post-merge Actions finishes. Investigate a post-merge CI failure separately and verify the active build. If two merges land close together, inspect both build records and check that the latest intended version remains active.

### Smoke checks

- Open home, About, filtered catalog, all six case studies and résumé by direct URL. Check titles, canonicals, page assets, search, stack layers, quick views, terminal, theme persistence, Back and the mobile menu. Follow the homepage story link, verify the About page’s work and project links, and check its public contact destinations.
- Request the HTML, `/about/_payload.json`, `/resume.pdf`, `/images/social.png`, `/favicon.png`, `/robots.txt` and `/sitemap.xml`. Check the 1200 × 630 social image and the production sitemap, with twenty entries in the Phase 1K dataset. On Preview, inspect `X-Robots-Tag` for both HTML and PDF and confirm the `noindex` and `nofollow` directives. Cloudflare may add its own `noindex` directive. On the production apex, expect neither a noindex header nor a noindex meta tag on canonical pages.
- Check CSP and caching on the actual responses. Hashed JS and CSS are immutable where listed in `_headers`. Stable paths revalidate. Request a nested missing page and check for the branded HTML, HTTP 404 and the error document's noindex meta tag. Request missing JS and confirm HTTP 404. Compare error cache headers with the intended behavior. Edge handling of the 404 may differ from the loopback server.
- Verify TLS, HTTP-to-HTTPS with path and query preserved, and apex identity. On the next release, leave an older tab open and navigate to an unloaded case study or dialog. Check that stale chunk recovery works without a reload loop.

## Recover production

If a build fails, check the branch, SHA, elapsed stage and active version in Cloudflare. Inspect Actions separately. Repair through a reviewed commit. If the active deployment is healthy, leave it serving traffic.

For a bad deployment, pause further merges and stop pending production publication. Under the agreed incident authorization, open **Workers & Pages → portfolio → Deployments**, select the recorded prior healthy version and choose **Rollback**. Verify that version receives 100% of traffic and repeat the appropriate public smoke checks. Allow for propagation and stale tabs. Revert the bad commit through a reviewed PR or merge a verified fix before resuming automatic publication. A dashboard rollback leaves Git and external configuration such as DNS, redirects, separate services and credentials as they were. Restore any separately changed external configuration from the private record. [Cloudflare rollback](https://developers.cloudflare.com/workers/versions-and-deployments/rollbacks/)
