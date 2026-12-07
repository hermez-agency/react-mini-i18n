# react-mini-i18n

[![CI](https://github.com/hermez-agency/react-mini-i18n/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/hermez-agency/react-mini-i18n/actions/workflows/ci.yml)

Translation for React, cut down to the essentials: a `key → text` dictionary, a
function, a component. No file format imposed, no loader, no configuration — you
hand it an object, it looks things up.

```tsx
import { setTranslation, Trans } from "react-mini-i18n"

setTranslation({ hello: "Hello", greeting: "Hello {{name}}" })

;<Trans>hello</Trans> // → Hello
;<Trans params={{ name: "Sam" }}>greeting</Trans> // → Hello Sam
```

A key missing from the dictionary is rendered as-is: untranslated text stays
readable, and you can use the sentence itself as the key.

## Installation

```bash
pnpm add react-mini-i18n
```

`react` (18.3+ or 19) is a peer dependency.

## API

### `translate(key, params?)`

Translates outside of React rendering — error messages, notifications,
attributes.

```ts
import { translate } from "react-mini-i18n"

toast.error(translate("The form is invalid"))
translate("Hello {{name}}", { name: "Sam" })
```

### `<Trans>`

The component equivalent. If the translation is an HTML fragment
(`"<b>Terms</b>"`), it is rendered as markup; otherwise the text is rendered
as-is.

```tsx
<Trans className="text-sm" params={{ count: 3 }}>
  {"{{count}} results"}
</Trans>
```

To put a React component in a sentence (a `<Link>`, a button with `onClick`…),
name the tags in the translation and pass the elements in `components`. The
content of the tag becomes the children of the element. This is an alternative
to the HTML rendering and is safer: the text is rendered by React, so params
are never interpreted as markup.

```tsx
setTranslation({ terms: "Accept <terms>the terms</terms>" })

<Trans components={{ terms: <Link to="/terms" /> }}>terms</Trans>
```

A tag with no matching component (or never closed) is rendered as text. Tags
may be nested one in another; self-closing tags are not supported.

#### Allowed HTML

An HTML translation is filtered before it is rendered, because the dictionary
often comes from an API. Only `b`, `i`, `em`, `strong`, `br` and `a` are kept,
`a` with its `href` and `title`. Any other tag is replaced by its content
(`script`, `style`, `iframe`… are removed with it) and any other attribute is
removed. A URL whose scheme is not `http`, `https`, `mailto` or `tel`
(`javascript:`, `data:`…) is removed, so the link stays as plain text.

`allowedTags` adds tags to that list, each with the attributes it may keep. A
tag already in the list is replaced, so `a: ["href", "title", "target"]` must
repeat the default attributes. Event handlers (`on…`) are removed even when
listed, and `src` goes through the same URL check as `href`.

```tsx
<Trans allowedTags={{ p: ["class"], img: ["src", "alt"] }}>intro</Trans>
```

`defaultAllowedTags` holds the default list.

### Filling the dictionary

```ts
import { setTranslation, addTrans, arrayToTranslationObject } from "react-mini-i18n"

setTranslation({ hello: "Hello" }) // replaces the whole dictionary
addTrans("bye", "Goodbye") // adds a single entry

// From a { key, value } list, as an API would serve it
setTranslation(arrayToTranslationObject(await api.get("/translations")))
```

`getTranslations()` returns the current dictionary and `hasTranslation(key)`
reports whether a key exists (case-insensitive).

### Collecting missing keys

`setMissingKeyHandler` registers a global callback, called once for each key
missing from the dictionary, with the key and the params of the lookup. The
rendering does not change: the key is still displayed as-is.

```ts
import { setMissingKeyHandler } from "react-mini-i18n"

setMissingKeyHandler((key, params) => {
  console.warn("Missing translation:", key, params)
  // or queue it for your translations API
})

setMissingKeyHandler(undefined) // removes the handler
```

A key is reported once until the dictionary is replaced (`setTranslation`) or
the key is added (`addTrans`), so re-renders do not flood the handler.

### Loading asynchronously

`TranslationProvider` fetches the dictionary on mount and renders its children
right away, showing each key until its translation arrives. To render a complete
first page, on a server for instance, pass the dictionary up front with
`initialTranslations`.

```tsx
<TranslationProvider provider={() => api.get("/translations")}>
  <App />
</TranslationProvider>
```

Two optional props shape what happens while the dictionary is in flight, and
when it fails:

- `fallback` is rendered instead of the children until `provider` resolves.
  Without it, the children render at once and show keys until the translations
  arrive.
- `onError` is called with the error if `provider` rejects. The children render
  anyway, with keys standing in for the translations, so a failed request never
  leaves the page blank.

```tsx
<TranslationProvider
  provider={() => api.get("/translations")}
  fallback={<Spinner />}
  onError={(error) => reportError(error)}
>
  <App />
</TranslationProvider>
```

Components below the provider can read the context to trigger a reload:

```ts
const { translations, updateTranslations } = useTranslationContext()
```

## One dictionary per application

The dictionary is a module-level singleton. If two copies of the package end up
in `node_modules`, each gets its own and half your translations will appear to
be ignored.

In practice: libraries that use it should declare `react-mini-i18n` as a
**peerDependency**, never a dependency — as
[`react-data-form`](https://github.com/hermez-agency/react-data-form) does.

## Development

```bash
pnpm install
pnpm test
pnpm typecheck
pnpm lint
pnpm build
```

### Releasing

```bash
pnpm changeset   # describe the change and its impact
```

CI publishes to npm once merged to `main`.

## License

MIT

---

A Hermez product — [hermez.dev](https://hermez.dev).
