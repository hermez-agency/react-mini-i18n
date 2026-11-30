import { translateWithParams } from "@/translateWithParams"

export type TranslationsBagInterface = Record<string, any>

let translations = {} as TranslationsBagInterface

const listeners = new Set<() => void>()

export const getTranslations = () => translations

/**
 * Subscribes to dictionary changes (`useSyncExternalStore` compatible).
 * Returns the function that unsubscribes.
 */
export function subscribeTranslations(listener: () => void): () => void {
  listeners.add(listener)

  return () => {
    listeners.delete(listener)
  }
}

const emitChange = () => listeners.forEach((listener) => listener())

export type MissingKeyHandler = (
  key: string,
  params?: TranslationsBagInterface
) => void

let missingKeyHandler: MissingKeyHandler | undefined

// Keys already reported, so a re-render does not report the same key again.
// Cleared whenever the dictionary or the handler changes.
const reportedKeys = new Set<string>()

/**
 * Registers a callback called once for each key missing from the dictionary,
 * with the key and the params of the lookup. Pass `undefined` to remove it.
 */
export function setMissingKeyHandler(handler: MissingKeyHandler | undefined) {
  missingKeyHandler = handler
  reportedKeys.clear()
}

export default function translate(
  key: string,
  params?: TranslationsBagInterface
): string {
  let value = translations[key]

  if (!value) {
    value = key

    if (missingKeyHandler && !reportedKeys.has(key)) {
      reportedKeys.add(key)
      missingKeyHandler(key, params)
    }
  }

  if (params) {
    value = translateWithParams(value, params)
  }

  return value
}

export function setTranslation(newTranslation: TranslationsBagInterface) {
  if (newTranslation === translations) return

  translations = newTranslation
  reportedKeys.clear()
  emitChange()
}

export function addTrans(key: string, value: string) {
  if (translations[key] === value) return

  // A new object, so the snapshot read by subscribers changes identity.
  translations = { ...translations, [key]: value }
  reportedKeys.delete(key)
  emitChange()
}
