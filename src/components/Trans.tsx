import { ReactElement, ReactNode, useSyncExternalStore } from "react"
import useTranslationContext from "@/provider/useTranslationContext"
import translate, { getTranslations, subscribeTranslations } from "@/translate"
import { escapeParams } from "@/escapeHtml"
import { parseComponents } from "@/parseComponents"
import { AllowedTags, defaultAllowedTags, sanitizeHtml } from "@/sanitizeHtml"

export interface TransPropsInterface {
  params?: Record<string, any>
  children?: ReactNode | string
  className?: string
  /** Elements that replace the named tags of the translation. */
  components?: Record<string, ReactElement>
  /**
   * Tags kept, on top of the default ones, when the translation is rendered as
   * HTML, each with the attributes it may keep: `{ p: [], img: ["src", "alt"] }`.
   */
  allowedTags?: AllowedTags
}

export function Trans({
  children,
  params,
  className,
  components,
  allowedTags,
}: TransPropsInterface) {
  const translateContext = useTranslationContext()
  // Re-render when the dictionary singleton changes (setTranslation, addTrans).
  useSyncExternalStore(subscribeTranslations, getTranslations, getTranslations)
  if (!children) return

  const trans = translateContext ? translateContext.translate : translate

  // Named tags become React elements: the text is rendered by React, not as
  // HTML, so nothing is escaped here.
  if (components) {
    const content = parseComponents(trans(children as string, params), components)
    return className ? <span className={className}>{content}</span> : <>{content}</>
  }

  // Params are escaped before being injected into markup: only the dictionary
  // may bring HTML, a value coming from a user is always rendered as text.
  const htmlContent = trans(
    children as string,
    params ? escapeParams(params) : params
  )
  if (isValidHtml(htmlContent)) {
    // The dictionary often comes from an API: only the allowed tags and
    // attributes of the translation reach the DOM.
    const safeHtml = sanitizeHtml(htmlContent, {
      ...defaultAllowedTags,
      ...allowedTags,
    })
    return <div dangerouslySetInnerHTML={{ __html: safeHtml }} />
  }
  if (className) {
    return <span className={className}>{trans(children as string, params)}</span>
  }

  return <>{trans(children as string, params)}</>
}

const isValidHtml = (str: string): boolean => {
  const regex = /^<([a-z]+)([^<]+)*(?:>(.*)<\/\1>|\s+\/>)$/i
  if (!regex.test(str)) {
    return false
  }

  const parser = new DOMParser()
  const doc = parser.parseFromString(str, "text/html")
  return doc.body.firstChild !== null
}
