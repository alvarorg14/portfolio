import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { SaxesParser } from 'saxes'
import { layerOrder } from '../shared/content/layers.ts'
import { layerMarker, type LayerMarker } from '../shared/content/schema.ts'

// Use the painted outlines as the source for hit regions and focus outlines.
export function readStackGeometry() {
  const artwork = readFileSync(
    new URL('../public/images/platform-stack.svg', import.meta.url),
    'utf8',
  )
  const silhouettes = new Map<string, string>()
  const groups = new Map<
    LayerMarker,
    { silhouette: string; transform: string }
  >()
  let viewBox = ''

  const parser = new SaxesParser({ xmlns: false })
  parser.on('opentag', ({ name, attributes }) => {
    if (name === 'svg' && !viewBox) viewBox = attributes.viewBox ?? ''
    if (name === 'path' && attributes.id && attributes.d)
      silhouettes.set(attributes.id, attributes.d)
    if (name === 'g' && attributes['data-layer']) {
      const marker = layerMarker.parse(attributes['data-layer'])
      assert(!groups.has(marker), `Duplicate stack artwork group: ${marker}`)
      const { transform, 'data-silhouette': silhouette } = attributes
      assert(silhouette && transform, `Missing stack geometry for ${marker}`)
      groups.set(marker, { silhouette, transform })
    }
  })
  parser.write(artwork).close()
  const [x, y, width = 0, height = 0] = viewBox.split(/\s+/).map(Number)
  assert(x === 0 && y === 0 && width > 0 && height > 0, 'Invalid stack viewBox')

  const plates = [...layerOrder].reverse().map((marker) => {
    const group = groups.get(marker)
    assert(group, `Missing stack artwork group: ${marker}`)
    const d = silhouettes.get(group.silhouette)
    assert(d, `Missing stack silhouette: ${group.silhouette}`)
    return { marker, d, transform: group.transform }
  })
  return { viewBox, width, height, plates }
}
