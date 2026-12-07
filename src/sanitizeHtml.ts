/** Allowed tags, each with the attributes it may keep. */
export type AllowedTags = Record<string, string[]>

/** Tags kept in an HTML translation when no `allowedTags` is given. */
export const defaultAllowedTags: AllowedTags = {
  b: [],
  i: [],
  em: [],
  strong: [],
  br: [],
  a: ["href", "title"],
}

// Removed together with their content, which is code or never meant as text.
const DROPPED_WITH_CONTENT = new Set([
  "script",
  "style",
  "template",
  "iframe",
  "object",
  "embed",
  "noscript",
])

const URL_ATTRIBUTES = new Set(["href", "src", "xlink:href", "action", "formaction"])
const SAFE_SCHEMES = new Set(["http", "https", "mailto", "tel"])

/**
 * Keeps only the allowed tags and attributes of an HTML fragment. A tag that is
 * not allowed is replaced by its content, an attribute that is not allowed is
 * removed. Event handlers (`on…`) are always removed, and a URL whose scheme is
 * not http, https, mailto or tel (`javascript:`, `data:`…) is removed too.
 */
export function sanitizeHtml(html: string, allowedTags: AllowedTags): string {
  const doc = new DOMParser().parseFromString(html, "text/html")
  sanitizeChildren(doc.body, allowedTags)
  return doc.body.innerHTML
}

function sanitizeChildren(parent: Element, allowedTags: AllowedTags): void {
  for (const node of Array.from(parent.childNodes)) {
    if (node.nodeType === Node.TEXT_NODE) continue
    if (node.nodeType !== Node.ELEMENT_NODE) {
      node.remove()
      continue
    }

    const element = node as Element
    const tag = element.tagName.toLowerCase()
    if (DROPPED_WITH_CONTENT.has(tag)) {
      element.remove()
      continue
    }

    sanitizeChildren(element, allowedTags)

    const attributes = allowedTags[tag]
    if (!attributes) {
      element.replaceWith(...Array.from(element.childNodes))
      continue
    }
    for (const { name, value } of Array.from(element.attributes)) {
      if (!isAllowedAttribute(name, value, attributes)) {
        element.removeAttribute(name)
      }
    }
  }
}

function isAllowedAttribute(
  name: string,
  value: string,
  allowed: string[]
): boolean {
  const lower = name.toLowerCase()
  if (lower.startsWith("on") || !allowed.includes(lower)) return false
  return !URL_ATTRIBUTES.has(lower) || isSafeUrl(value)
}

// Browsers ignore control characters and spaces in a scheme
// (`java\tscript:`), so they are stripped before reading it.
function isSafeUrl(url: string): boolean {
  // eslint-disable-next-line no-control-regex
  const normalized = url.replace(/[\u0000- \u007f-\u009f]/g, "")
  const scheme = /^([a-z][a-z0-9+.-]*):/i.exec(normalized)
  return !scheme || SAFE_SCHEMES.has(scheme[1].toLowerCase())
}
