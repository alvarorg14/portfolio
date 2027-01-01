import { parse, type DefaultTreeAdapterTypes } from 'parse5'

export type Element = DefaultTreeAdapterTypes.Element

export function htmlElements(html: string): Element[] {
  const elements: Element[] = []
  function visit(node: DefaultTreeAdapterTypes.Node) {
    if ('tagName' in node) elements.push(node)
    if ('childNodes' in node) node.childNodes.forEach(visit)
  }
  visit(parse(html, { sourceCodeLocationInfo: true }))
  return elements
}

export function attr(element: Element, name: string) {
  return element.attrs.find((attribute) => attribute.name === name)?.value
}

export function escapeHtml(text: string) {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}

export function textContent(element: Element) {
  return element.childNodes
    .map((child): string =>
      'value' in child
        ? child.value
        : 'tagName' in child
          ? textContent(child)
          : '',
    )
    .join('')
}
