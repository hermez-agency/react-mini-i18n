---
"react-mini-i18n": minor
---

Add `setMissingKeyHandler` to collect the keys missing from the dictionary.

The callback receives the key and the params of the lookup, once per missing
key. Nothing is called when the key exists, and the default behavior (the key
is displayed as-is) is unchanged.
