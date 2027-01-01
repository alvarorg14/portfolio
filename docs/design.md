# Design system

The preserved [reference exports](design/reference/) contain the approved monogram, stack artwork, and the three original project illustrations. The foundation page at `/` samples the palette, typography, and controls.

## Tokens and layout

- `app/assets/css/tokens.css` defines the graphite and light palettes, font families, responsive type scale, spacing, radii, and motion values. It maps semantic colors into Tailwind and Nuxt UI.
- The root defaults to dark. Adding `.light` to a scope applies the light tokens, including the native control color scheme. The sample uses a local light card. Theme selection and persistence belong to a later milestone.
- The centered container uses 86% up to 1200 px, 90% at widths up to 1080 px, and 88% at widths up to 780 px. Section padding is 60 px by default and 38 px at mobile widths.
- Inter serves headings and body text. DM Mono Regular serves metadata. Only Inter is preloaded. Both Latin subsets include accented Spanish characters.
- The primary control uses a cobalt gradient and white text. Use the accent focus outline and the reduced-motion tokens when adding controls and animation.

## Local assets and provenance

| Asset                                     | Source and preparation                                                                                                                                                                                                                              |
| ----------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `public/fonts/inter-latin-variable.woff2` | Latin weight-variable subset from [Fontsource Inter 6.0.3](https://www.npmjs.com/package/@fontsource-variable/inter/v/6.0.3). [Inter upstream](https://github.com/rsms/inter) and [SIL Open Font License](licenses/inter-OFL.txt).                  |
| `public/fonts/dm-mono-latin-400.woff2`    | Latin 400 normal subset from [Fontsource DM Mono 6.0.1](https://www.npmjs.com/package/@fontsource/dm-mono/v/6.0.1). [DM Mono upstream](https://github.com/google/fonts/tree/main/ofl/dmmono) and [SIL Open Font License](licenses/dm-mono-OFL.txt). |
| `public/images/portrait.webp`             | [Approved GitHub portrait](https://avatars.githubusercontent.com/u/90835490?v=4), requested at 160 × 160 pixels and converted to WebP.                                                                                                              |
| `public/images/monogram.svg`              | Byte-for-byte copy of the supplied monogram reference used as the favicon and in the sample.                                                                                                                                                        |
| Lucide icons                              | Bundled locally from `@iconify-json/lucide` through Nuxt Icon. See [Lucide's license](https://lucide.dev/license).                                                                                                                                  |
