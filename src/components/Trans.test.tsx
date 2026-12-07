import { Profiler } from "react"
import { beforeEach, describe, expect, it } from "vitest"
import { act, render, screen } from "@testing-library/react"
import { Trans } from "@/components/Trans"
import { addTrans, setTranslation } from "@/translate"
import { TranslationContext } from "@/provider/TranslationContext"

describe("Trans", () => {
  beforeEach(() => {
    setTranslation({})
  })

  it("renders the translation of its content", () => {
    setTranslation({ hello: "Hello" })
    render(<Trans>hello</Trans>)
    expect(screen.getByText("Hello")).toBeInTheDocument()
  })

  it("renders the original text when no translation exists", () => {
    render(<Trans>Raw text</Trans>)
    expect(screen.getByText("Raw text")).toBeInTheDocument()
  })

  it("interpolates parameters", () => {
    setTranslation({ greeting: "Hello {{name}}" })
    render(<Trans params={{ name: "Sam" }}>greeting</Trans>)
    expect(screen.getByText("Hello Sam")).toBeInTheDocument()
  })

  it("wraps the text in a span when a class name is given", () => {
    const { container } = render(<Trans className="heading">Text</Trans>)
    expect(container.querySelector("span.heading")).not.toBeNull()
  })

  it("renders nothing without content", () => {
    const { container } = render(<Trans />)
    expect(container).toBeEmptyDOMElement()
  })

  it("renders a translation that is an HTML fragment as markup", () => {
    setTranslation({ cgu: "<b>Terms</b>" })
    const { container } = render(<Trans>cgu</Trans>)
    expect(container.querySelector("b")?.textContent).toBe("Terms")
  })

  it("renders a param injected into an HTML translation as text", () => {
    setTranslation({ welcome: "<i>Hello <b>{{name}}</b></i>" })
    const name = '<img src="x" onerror="alert(1)"><script>alert(2)</script>'
    const { container } = render(<Trans params={{ name }}>welcome</Trans>)

    // The markup of the dictionary is kept…
    expect(container.querySelector("i > b")?.textContent).toBe(name)
    // …but the param adds no element of its own.
    expect(container.querySelector("img")).toBeNull()
    expect(container.querySelector("script")).toBeNull()
  })

  it("renders a param that is itself markup as text", () => {
    setTranslation({ greeting: "{{name}}" })
    const name = '<b onmouseover="alert(1)">Sam</b>'
    const { container } = render(<Trans params={{ name }}>greeting</Trans>)

    expect(container.querySelector("b")).toBeNull()
    expect(container.textContent).toBe(name)
  })

  it("updates a mounted Trans after setTranslation", () => {
    setTranslation({ hello: "Hello" })
    render(<Trans>hello</Trans>)

    act(() => setTranslation({ hello: "Bonjour" }))

    expect(screen.getByText("Bonjour")).toBeInTheDocument()
  })

  it("updates a mounted Trans after addTrans", () => {
    render(<Trans>hello</Trans>)
    expect(screen.getByText("hello")).toBeInTheDocument()

    act(() => addTrans("hello", "Hello"))

    expect(screen.getByText("Hello")).toBeInTheDocument()
  })

  it("does not render again when the dictionary does not change", () => {
    const dictionary = { hello: "Hello" }
    setTranslation(dictionary)
    let commits = 0
    render(
      <Profiler id="trans" onRender={() => commits++}>
        <Trans>hello</Trans>
      </Profiler>
    )
    const before = commits

    act(() => {
      setTranslation(dictionary)
      addTrans("hello", "Hello")
    })

    expect(commits).toBe(before)
  })

  it("prefers the translate function provided by the context", () => {
    setTranslation({ hello: "Hello" })
    render(
      <TranslationContext.Provider
        value={{
          translations: {},
          updateTranslations: () => {},
          translate: () => "From the context",
        }}
      >
        <Trans>hello</Trans>
      </TranslationContext.Provider>
    )
    expect(screen.getByText("From the context")).toBeInTheDocument()
  })

  describe("HTML allow-list", () => {
    it("keeps the default tags and the href of a link", () => {
      setTranslation({
        rich: '<b>Read <a href="https://example.com/terms" title="Terms">the <em>terms</em></a><br><i>and</i> <strong>sign</strong></b>',
      })
      const { container } = render(<Trans>rich</Trans>)

      const link = container.querySelector("b > a")
      expect(link).toHaveAttribute("href", "https://example.com/terms")
      expect(link).toHaveAttribute("title", "Terms")
      expect(container.querySelector("a > em")).toHaveTextContent("terms")
      expect(container.querySelector("br")).not.toBeNull()
      expect(container.querySelector("i")).toHaveTextContent("and")
      expect(container.querySelector("strong")).toHaveTextContent("sign")
    })

    it("removes a script tag and its content", () => {
      setTranslation({ evil: "<b>Hi<script>window.__xss = true</script></b>" })
      const { container } = render(<Trans>evil</Trans>)

      expect(container.querySelector("script")).toBeNull()
      expect(container.querySelector("b")?.textContent).toBe("Hi")
    })

    it("does not run an event handler of the dictionary", async () => {
      const w = window as unknown as { __xss?: boolean }
      delete w.__xss
      setTranslation({
        evil: '<b onmouseover="window.__xss = true">Hi <img src="x" onerror="window.__xss = true"><svg onload="window.__xss = true"></svg></b>',
      })
      const { container } = render(<Trans>evil</Trans>)
      await new Promise((resolve) => setTimeout(resolve, 20))

      const bold = container.querySelector("b")
      expect(bold).not.toHaveAttribute("onmouseover")
      bold?.dispatchEvent(new MouseEvent("mouseover", { bubbles: true }))
      expect(container.querySelector("img, svg")).toBeNull()
      expect(container.innerHTML).not.toMatch(/on(error|load|mouseover)/)
      expect(w.__xss).toBeUndefined()
    })

    it("replaces a tag outside the list by its content", () => {
      setTranslation({ text: '<b>A <span style="color:red">red</span> word</b>' })
      const { container } = render(<Trans>text</Trans>)

      expect(container.querySelector("span")).toBeNull()
      expect(container.querySelector("b")?.textContent).toBe("A red word")
    })

    it("removes the attributes outside the list", () => {
      setTranslation({
        link: '<a href="/terms" style="position:fixed" target="_blank" class="x">Terms</a>',
      })
      const { container } = render(<Trans>link</Trans>)

      const link = container.querySelector("a")
      expect(link?.getAttributeNames()).toEqual(["href"])
    })

    it.each([
      "javascript:alert(1)",
      "JavaScript:alert(1)",
      " javascript:alert(1)",
      "java\tscript:alert(1)",
      "javascript&#58;alert(1)",
      "data:text/html;base64,PHNjcmlwdD5hbGVydCgxKTwvc2NyaXB0Pg==",
      "vbscript:msgbox(1)",
    ])("neutralizes the href %s", (href) => {
      setTranslation({ link: `<a href="${href}">Click</a>` })
      const { container } = render(<Trans>link</Trans>)

      const link = container.querySelector("a")
      expect(link).toHaveTextContent("Click")
      expect(link).not.toHaveAttribute("href")
    })

    it.each([
      "https://example.com",
      "http://example.com",
      "/terms",
      "#top",
      "mailto:a@b.c",
      "tel:+33100000000",
    ])("keeps the href %s", (href) => {
      setTranslation({ link: `<a href="${href}">Click</a>` })
      const { container } = render(<Trans>link</Trans>)

      expect(container.querySelector("a")).toHaveAttribute("href", href)
    })

    it("extends the list with allowedTags", () => {
      setTranslation({
        text: '<p class="lead">Hello <u>you</u> <img src="javascript:alert(1)" alt="x" onerror="alert(1)"></p>',
      })
      const { container } = render(
        <Trans allowedTags={{ p: ["class"], img: ["src", "alt", "onerror"] }}>
          text
        </Trans>
      )

      expect(container.querySelector("p")).toHaveClass("lead")
      // The default tags are still allowed, the others are still removed…
      expect(container.querySelector("u")).toBeNull()
      // …and an extended tag keeps neither a handler nor an unsafe URL.
      const img = container.querySelector("img")
      expect(img?.getAttributeNames()).toEqual(["alt"])
    })
  })

  describe("components", () => {
    it("replaces a named tag by the component, its content as children", () => {
      setTranslation({ terms: "Accept <terms>the terms</terms> now" })
      const { container } = render(
        <Trans components={{ terms: <a href="/terms" /> }}>terms</Trans>
      )
      const link = screen.getByRole("link", { name: "the terms" })
      expect(link).toHaveAttribute("href", "/terms")
      expect(container).toHaveTextContent("Accept the terms now")
    })

    it("handles a component nested in another one", () => {
      setTranslation({ nested: "<b>Read <i>this</i> first</b>" })
      const { container } = render(
        <Trans components={{ b: <strong />, i: <em /> }}>nested</Trans>
      )
      expect(container.querySelector("strong > em")).toHaveTextContent("this")
      expect(container).toHaveTextContent("Read this first")
    })

    it("renders an unknown tag as text", () => {
      setTranslation({ unknown: "A <foo>b</foo> c" })
      const { container } = render(
        <Trans components={{ bar: <strong /> }}>unknown</Trans>
      )
      expect(container).toHaveTextContent("A <foo>b</foo> c")
      expect(container.querySelector("strong")).toBeNull()
    })

    it("interpolates params and never injects them as markup", () => {
      setTranslation({ hi: "<b>Hi {{name}}</b>" })
      const { container } = render(
        <Trans params={{ name: "<i>Sam</i>" }} components={{ b: <strong /> }}>
          hi
        </Trans>
      )
      expect(container.querySelector("i")).toBeNull()
      expect(container).toHaveTextContent("Hi <i>Sam</i>")
    })

    it("keeps the existing rendering without the prop", () => {
      setTranslation({ bold: "<b>Terms</b>" })
      const { container } = render(<Trans>bold</Trans>)
      expect(container.querySelector("b")).toHaveTextContent("Terms")
    })
  })
})
