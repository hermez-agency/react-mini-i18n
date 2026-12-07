/**
 * react-mini-i18n — public API.
 */

export * from "@/translate"
export { default as translate } from "@/translate"
export * from "@/translateWithParams"
export * from "@/hasTranslation"
export * from "@/arrayToTranslationObject"
export * from "@/components/Trans"
export { defaultAllowedTags } from "@/sanitizeHtml"
export type { AllowedTags } from "@/sanitizeHtml"
export * from "@/provider/TranslationContext"
export * from "@/provider/TranslationProvider"
export { default as useTranslationContext } from "@/provider/useTranslationContext"
