# Design system

The preserved [reference exports](design/reference/) contain the approved monogram, stack artwork, and the three original project illustrations. The homepage uses these exports alongside the local portrait and fonts.

## Tokens and layout

- `app/assets/css/tokens.css` defines the graphite and light palettes, font families, responsive type scale, spacing, radii, and motion values. It maps semantic colors into Tailwind and Nuxt UI.
- The root defaults to dark. The header theme button switches the root tokens, native control color scheme, and browser theme color for the current browsing session and future visits. The same-origin head script applies an explicit saved choice before paint.
- The centered container uses 86% up to 1200 px, 90% at widths up to 1080 px, and 88% at widths up to 780 px. Section padding is 60 px by default and 38 px at mobile widths.
- Inter serves headings and body text. DM Mono Regular serves metadata. Only Inter is preloaded. Both Latin subsets include accented Spanish characters.
- The primary control uses a cobalt gradient and white text. Use the accent focus outline and the reduced-motion tokens when adding controls and animation.

## Local assets and provenance

| Asset                                     | Source and preparation                                                                                                                                                                                                                              |
| ----------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `public/fonts/inter-latin-variable.woff2` | Latin weight-variable subset from [Fontsource Inter 6.0.3](https://www.npmjs.com/package/@fontsource-variable/inter/v/6.0.3). [Inter upstream](https://github.com/rsms/inter) and [SIL Open Font License](licenses/inter-OFL.txt).                  |
| `public/fonts/dm-mono-latin-400.woff2`    | Latin 400 normal subset from [Fontsource DM Mono 6.0.1](https://www.npmjs.com/package/@fontsource/dm-mono/v/6.0.1). [DM Mono upstream](https://github.com/google/fonts/tree/main/ofl/dmmono) and [SIL Open Font License](licenses/dm-mono-OFL.txt). |
| `public/images/portrait.webp`             | [Approved GitHub portrait](https://avatars.githubusercontent.com/u/90835490?v=4), requested at 160 × 160 pixels and converted to WebP.                                                                                                              |
| `public/images/monogram.svg`              | Byte-for-byte copy of the supplied monogram used as the favicon. The header traces the same paths in the current text color and keeps the original blue dot.                                                                                        |
| Lucide icons                              | Bundled locally from `@iconify-json/lucide` through Nuxt Icon. See [Lucide's license](https://lucide.dev/license).                                                                                                                                  |

| `public/images/platform-stack.svg` | Static derivative of the stack export. The source markers, leader lines, and l0–l2 group identifiers are retained. The HTML callout buttons use theme colors and become a single legend at 900 px and below. A transparent SVG hit area follows each visible plate and activates the corresponding button. The artwork carries its own description in every mode. The Kubernetes wheel is part of the original export. |
| `local-pvc-exporter.svg`, `openlicensd.svg`, `multicloud-gitops.svg` | Byte-for-byte copies of the three matching project exports in `public/images/projects/`. |
| `kubewattch.svg`, `reviewforge.svg`, `mowercare.svg` | Original portfolio illustrations in `public/images/projects/`. The power trace, pull request graph, and mower fleet use amber, rose, and green accents on the same 400 × 180 isometric grid. |

## Catalog, case studies, and résumé

The catalog extends the homepage card styling and moves from three columns to two and then one. Search controls use the existing border, color, focus and sizing tokens. Case studies pair the project artwork with a compact introduction and use a shared reading width for prose. The résumé uses one single-column document on screen and in print. The print stylesheet sets A4 portrait, 14 mm margins, white paper, dark type and underlined links, with site chrome hidden.

See [development](development.md) for review screenshots and the PDF inspection commands.

## Interaction surfaces

The header keeps the five primary links and uses compact controls for Quick access, the terminal, and the theme. The native mobile disclosure works in generated HTML. After hydration, explicit destinations receive focus and section tracking follows ordinary scrolling without changing the address.

One native modal hosts layer notes, project and résumé previews, Quick access, and the terminal. The dialog keeps Close visible above its scrollable content. The modal uses the page's surface and field tokens, fits the dynamic viewport, and allows text selection. Keyboard openings focus the heading or the ready input. Dismissal restores the opener, and a destination handoff focuses the named section or page heading. Project and résumé preview triggers remain conventional links for modified activations and script-free access.

## Sharing and error design

The generator composes the 1200 × 630 social PNG from the approved monogram, stack artwork, public role and name, using the local Inter face. The 32 × 32 PNG favicon uses the same monogram. The error page uses the existing display, secondary action and theme treatments. Review the sharing image and both error themes alongside the regular page baselines.
