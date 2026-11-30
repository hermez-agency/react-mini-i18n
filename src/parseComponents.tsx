import { cloneElement, Fragment, ReactElement, ReactNode } from "react"

const TAG = /<([a-zA-Z][\w-]*)>/g

/**
 * Replaces named tags (`<terms>…</terms>`) by the matching element of
 * `components`, the content of the tag becoming its children. A tag without a
 * matching component, or never closed, stays in the output as plain text.
 */
export function parseComponents(
  text: string,
  components: Record<string, ReactElement>
): ReactNode[] {
  const nodes: ReactNode[] = []
  let cursor = 0
  let match: RegExpExecArray | null
  TAG.lastIndex = 0

  while ((match = TAG.exec(text))) {
    const name = match[1]
    const closing = `</${name}>`
    const start = match.index
    const contentStart = start + match[0].length
    const end = components[name] ? findClosing(text, name, contentStart) : -1
    if (end === -1) continue

    if (start > cursor) nodes.push(text.slice(cursor, start))
    const inner = parseComponents(text.slice(contentStart, end), components)
    nodes.push(
      <Fragment key={nodes.length}>
        {cloneElement(components[name], undefined, ...inner)}
      </Fragment>
    )
    cursor = end + closing.length
    TAG.lastIndex = cursor
  }

  if (cursor < text.length) nodes.push(text.slice(cursor))
  return nodes
}

// Index of the closing tag matching an opening tag of the same name, so that
// `<b>a <b>b</b> c</b>` closes on the last one.
function findClosing(text: string, name: string, from: number): number {
  const open = `<${name}>`
  const close = `</${name}>`
  let depth = 1
  let i = from
  while (i < text.length) {
    const nextClose = text.indexOf(close, i)
    if (nextClose === -1) return -1
    const nextOpen = text.indexOf(open, i)
    if (nextOpen !== -1 && nextOpen < nextClose) {
      depth++
      i = nextOpen + open.length
    } else {
      depth--
      if (depth === 0) return nextClose
      i = nextClose + close.length
    }
  }
  return -1
}
