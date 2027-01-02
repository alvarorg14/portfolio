# Design system

The preserved [reference exports](design/reference/) contain the approved monogram, stack artwork, and the three original project illustrations. The homepage uses these exports alongside the local portrait and fonts.

## Tokens and layout

- `app/assets/css/tokens.css` defines the graphite and light palettes, font families, responsive type scale, spacing, radii, and motion values. It maps semantic colors into Tailwind and Nuxt UI.
- The root defaults to dark. The header theme button switches the root tokens, native control color scheme, and browser theme color for the current browsing session and future visits. The same-origin head script applies an explicit saved choice before paint.
- The centered container uses 86% up to 1200 px, 90% at widths up to 1080 px, and 88% at widths up to 780 px. Section padding is 60 px by default and 38 px at mobile widths.
- Inter serves headings and body text. DM Mono Regular serves metadata. Only Inter is preloaded. Both Latin subsets include accented Spanish characters.
- The primary control uses a cobalt gradient and white text. Use the accent focus outline and the reduced-motion tokens when adding controls and animation.

## Local assets and provenance

| Asset                                                                | Source and preparation                                                                                                                                                                                                                              |
| -------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `public/fonts/inter-latin-variable.woff2`                            | Latin weight-variable subset from [Fontsource Inter 6.0.3](https://www.npmjs.com/package/@fontsource-variable/inter/v/6.0.3). [Inter upstream](https://github.com/rsms/inter) and [SIL Open Font License](licenses/inter-OFL.txt).                  |
| `public/fonts/dm-mono-latin-400.woff2`                               | Latin 400 normal subset from [Fontsource DM Mono 6.0.1](https://www.npmjs.com/package/@fontsource/dm-mono/v/6.0.1). [DM Mono upstream](https://github.com/google/fonts/tree/main/ofl/dmmono) and [SIL Open Font License](licenses/dm-mono-OFL.txt). |
| `public/images/portrait.webp`                                        | [Approved GitHub portrait](https://avatars.githubusercontent.com/u/90835490?v=4), requested at 160 × 160 pixels and converted to WebP.                                                                                                              |
| `public/images/monogram.svg`                                         | Byte-for-byte copy of the supplied monogram used as the favicon. The header traces the same paths in the current text color and keeps the original blue dot.                                                                                        |
| Lucide icons                                                         | Bundled locally from `@iconify-json/lucide` through Nuxt Icon. See [Lucide's license](https://lucide.dev/license).                                                                                                                                  |
| `public/images/platform-stack.svg`                                   | Original Phase 1H SVG inspired by the approved mockup and the preserved three-layer stack export. The sharing image uses the same SVG without the HTML labels and leader lines.                                                                     |
| `local-pvc-exporter.svg`, `openlicensd.svg`, `multicloud-gitops.svg` | Byte-for-byte copies of the three matching project exports in `public/images/projects/`.                                                                                                                                                            |
| `kubewattch.svg`, `reviewforge.svg`, `mowercare.svg`                 | Original portfolio illustrations in `public/images/projects/`. The power trace, pull request graph, and mower fleet use amber, rose, and green accents on the same 400 × 180 isometric grid.                                                        |

## Platform stack

The 660 × 540 canvas matches the original hero footprint. The new artwork uses four stepped chassis, a brighter top deck, recessed front panels, illuminated rims and a common isometric slope. L3 carries three tools linked by circuitry, L2 centers the GPU accelerator, L1 gives four marks equal space, and L0 flanks a physical rack pair with white AWS and Google Cloud marks. SVG gradients handle the materials and shadows. The page theme tones the surrounding traces, grid, glows and leader lines.

Desktop shows four numbered callouts with alternating leaders. At 1080 px and below, the same labels move into a compact two-column legend and the leaders disappear. The legend can become single-column in a very narrow container. The hover and keyboard-focus preview fits beside the plate at desktop widths. The dialog supplies the full list at every width.

The build reads the plate outlines and transforms from the checked-in SVG for the hit overlay. Upper plates win where silhouettes overlap, and the active outline is clipped against higher plates. Leaders can keep a hover preview open during pointer travel. They have no activation action. Label and plate activation share the same focus-return button.

### Technology marks

Marks identify tools discussed in the portfolio. The surrounding artwork is original. The technology marks use a white treatment on the blue chassis.

| Position | Mark and treatment                                           | Source and terms                                                                                                                                                                                                                                                                                       |
| -------- | ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| L3       | GitHub Invertocat in white                                   | [Primer Octicons mark-github-24](https://github.com/primer/octicons/blob/main/icons/mark-github-24.svg), [MIT notice](licenses/octicons-MIT.txt), [GitHub logo policy](https://docs.github.com/en/site-policy/other-site-policies/github-logo-policy)                                                  |
| L3       | Argo CD mascot and Backstage icon in official white variants | [CNCF Argo icon](https://github.com/cncf/artwork/blob/main/projects/argo/icon/white/argo-icon-white.svg), [CNCF Backstage icon](https://github.com/cncf/artwork/blob/main/projects/backstage/icon/white/backstage-icon-white.svg), [CNCF artwork terms](licenses/cncf-artwork.md)                      |
| L1       | Kubernetes and Prometheus in official white variants         | [CNCF Kubernetes icon](https://github.com/cncf/artwork/blob/main/projects/kubernetes/icon/white/kubernetes-icon-white.svg), [CNCF Prometheus icon](https://github.com/cncf/artwork/blob/main/projects/prometheus/icon/white/prometheus-icon-white.svg), [CNCF artwork terms](licenses/cncf-artwork.md) |
| L1       | Terraform in white                                           | [Simple Icons Terraform 15.0.0](https://github.com/simple-icons/simple-icons/blob/15.0.0/icons/terraform.svg), [CC0 notice](licenses/simple-icons-CC0.md), [HashiCorp trademark policy](https://www.hashicorp.com/en/trademark-policy)                                                                 |
| L1       | Grafana in white                                             | [Simple Icons Grafana 15.0.0](https://github.com/simple-icons/simple-icons/blob/15.0.0/icons/grafana.svg), [CC0 notice](licenses/simple-icons-CC0.md), [Grafana Labs trademark policy](https://grafana.com/trademark-policy/)                                                                          |
| L0       | AWS wordmark and smile in white                              | [Font Awesome Free AWS 6.7.2 by Fonticons, Inc.](https://github.com/FortAwesome/Font-Awesome/blob/6.7.2/svgs/brands/aws.svg), [CC BY 4.0 notice](licenses/font-awesome-CC-BY.txt), [AWS trademark guidelines](https://aws.amazon.com/trademark-guidelines/)                                            |
| L0       | Google Cloud in white                                        | [Simple Icons Google Cloud 15.0.0](https://github.com/simple-icons/simple-icons/blob/15.0.0/icons/googlecloud.svg), [CC0 notice](licenses/simple-icons-CC0.md), [Google Cloud branding guidelines](https://services.google.com/fh/files/misc/external_customer_co_branding_eligibility.pdf)            |

The SVG embeds the sourced vector shapes as local symbols with their proportions preserved. The integration removes export metadata and uses internal references. [Linux Foundation trademark usage guidelines](https://www.linuxfoundation.org/trademark-usage/) apply to the CNCF marks.

## Catalog, case studies, and résumé

The catalog extends the homepage card styling and moves from three columns to two and then one. Search controls use the existing border, color, focus and sizing tokens. Case studies pair the project artwork with a compact introduction and use a shared reading width for prose. The résumé uses one single-column document on screen and in print. The print stylesheet sets A4 portrait, 14 mm margins, white paper, dark type and underlined links, with site chrome hidden.

See [development](development.md) for review screenshots and the PDF inspection commands.

## Experience and education

The experience index groups adjacent positions by employer. Its connected timeline uses a narrow date rail on desktop and puts dates above the role titles on phones. A written Current role label accompanies the decorative markers. Education uses two editorial rows with thin dividers. Details share the case-study reading width and use explicit titles and periods in the introduction. Independent-project links sit below the professional example in a dedicated panel. The homepage groups the two Empathy.co backend roles in one row with separately focusable links.

## About page

The homepage links from its two-paragraph About section to the essay. The dedicated page places the local portrait, name and location beside the opening on wide screens and above it at widths of 780 px and below. The essay uses the shared reading width. The two homelab questions form a single list with a thin divider and direct case-study links, followed by the shared contact buttons.

## Interaction surfaces

The header keeps the six primary links and uses compact controls for Quick access, the terminal, and the theme. About leads to the homepage section on home and to the essay from interior pages. The native mobile disclosure works in generated HTML. After hydration, explicit destinations receive focus and section tracking follows ordinary scrolling without changing the address.

One native modal hosts layer notes, project and résumé previews, Quick access, and the terminal. The dialog keeps Close visible above its scrollable content. The modal uses the page's surface and field tokens, fits the dynamic viewport, and allows text selection. Keyboard openings focus the heading or the ready input. Dismissal restores the opener, and a destination handoff focuses the named section or page heading. Project and résumé preview triggers remain conventional links for modified activations and script-free access.

## Sharing and error design

The generator composes the 1200 × 630 social PNG from the approved monogram, stack artwork, public role and name, using the local Inter face. The 32 × 32 PNG favicon uses the same monogram. The error page uses the existing display, secondary action and theme treatments. Review the sharing image and both error themes alongside the regular page baselines.

## Certification marks and roadmap

The homepage uses the existing profile columns and a compact 64 px program mark. The catalog pairs a larger mark with an editorial row, and the detail page uses the case-study reading width. The roadmap connects native disclosures with a thin circuit line. It uses text and distinct shapes for earned, studying and planned milestones, with a separate upcoming requirement before its effective date. The connected track runs vertically at phone widths. Both themes preserve the program mark’s original colors.

`public/images/certifications/ckad.svg` derives from CNCF’s CKAD color program mark at revision `61532d8121546117e3383c3c1654a22c9eec49a7`. The supplied source SHA-256 is `a72c31ec49a5b71541f27d94268ea98d4174ba568cd5e9fc46e351f9985f9f88`. The app copy removes the unused export style and translates the two class fills to matching SVG presentation attributes for CSP. Its geometry, colors, and view box are preserved. The mark identifies the certification program. Personal credential verification has its own optional link. [Pinned artwork](https://github.com/cncf/artwork/blob/61532d8121546117e3383c3c1654a22c9eec49a7/other/ckad/color/kubernetes-ckad-color.svg) · [Upstream notice](https://github.com/cncf/artwork/blob/61532d8121546117e3383c3c1654a22c9eec49a7/LICENSE.md) · [Linux Foundation trademark guidelines](https://www.linuxfoundation.org/trademark-usage/)
