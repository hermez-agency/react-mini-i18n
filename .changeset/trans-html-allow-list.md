---
"react-mini-i18n": minor
---

Filter the HTML translations of `<Trans>` through an allow-list of tags.

The dictionary often comes from an API, and an HTML translation was injected as
is: a compromised entry could bring a `<script>` or an `onerror=` handler. Only
`b`, `i`, `em`, `strong`, `br` and `a` (with `href` and `title`) are now kept;
other tags are replaced by their content, other attributes are removed, and a
`href` whose scheme is not http, https, mailto or tel (`javascript:`…) is
removed. The new `allowedTags` prop extends the list.
