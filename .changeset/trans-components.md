---
"react-mini-i18n": minor
---

Add a `components` prop to `<Trans>` to replace named tags of a translation
(`"Accept <terms>the terms</terms>"`) by React elements, the content of the tag
becoming their children. An unknown tag is rendered as text. The HTML rendering
is unchanged.
