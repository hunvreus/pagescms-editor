# Editor

`Editor` is a format-aware TipTap component (`HTML` or `Markdown`) with:
- Bubble menu formatting controls
- Slash commands
- Links, images (including ALT editing), and tables

Mounting the editor or changing `disabled` does not emit `onChange`; content changes do.

Component export:
- `Editor` from `src/components/ui/editor.tsx`

## Local Development

```bash
npm install
npm run dev
```

Build:

```bash
npm run registry:build
npm run build
```

`npm run build` now:
- builds client assets
- builds SSR entry
- prerenders `/` into `dist/index.html`

## Verify changes

Install the test browsers once with `npx playwright install chromium firefox webkit`.
Run `npm run validate` for the same browser, registry, build and consumer checks as CI.
For a focused browser run use `npm test -- <test-file>`.

## Website deployment

GitHub Actions validates branches and pull requests. A successful push to `main` updates staging. Check the preview and copy the full commit SHA from the successful run.

With production approval, open **Actions → Deploy to production → Run workflow**, select `main` and enter that SHA. From the repository, the equivalent command is `gh workflow run deploy.yml --ref main -f sha=FULL_COMMIT_SHA`.

GitHub checks that the commit passed staging on `main` and asks [Workers Builds](https://developers.cloudflare.com/api/builds/triggers/methods/create-build/) to deploy that exact commit. The workflow verifies the build ID, trigger, commit and outcome before checking the live site.

If GitHub times out or the run is canceled, Cloudflare may still finish the deployment. Inspect the build and active Worker version before retrying. To roll back, restore the previous Worker version in Cloudflare.

Keep the production Git connection and its build token in Cloudflare. Disable automatic builds on push and preview builds. Build with `npm run registry:build && npm run build` and deploy with `npx --yes wrangler@4.171.0 deploy --config wrangler.jsonc`. The live check compares the published registry with the committed file from the staged revision.

Restrict both GitHub environments to `main`. Staging uses `CLOUDFLARE_API_TOKEN`. Configure two values in production.

- Set the variable `CLOUDFLARE_BUILD_TRIGGER_ID` to the UUID of the production trigger for this repository.
- Set the secret `CLOUDFLARE_BUILDS_TOKEN` to a [user API token](https://developers.cloudflare.com/workers/ci-cd/builds/api-reference/) with Workers Builds Configuration edit access for the target account. This permission can change other builds in that account. Cloudflare uses its own build token to deploy.

The [editor preview](https://staging-editor.pages-cms.workers.dev/) runs on a separate Worker. Production serves https://editor.pagescms.org/ and the public registry.

Check `/` and `/r/editor.json` after deployment.

## Styling Model

- Uses shadcn-style Tailwind utility classes and semantic tokens.
- Uses local shadcn component files where needed (`button`, `tabs`).
- Demo/base styles live in `src/index.css`.
- Modifier-click block selections retain the theme's foreground color, including when the browser hides the native selection highlight. Selection does not change the serialized content.

## Registry

Registry source:
- `registry.json`
- `registry/default/editor/*`

Build registry artifacts:

```bash
npm run registry:build
```

Generated files:
- `public/r/registry.json`
- `public/r/editor.json`

## Install In Another Project

Install this component from the editor registry:

```bash
npx shadcn@latest add https://editor.pagescms.org/r/editor.json
```

## Basic Usage

```tsx
import { useState } from "react";
import { Editor } from "@/components/ui/editor";

export function Example() {
  const [value, setValue] = useState("");

  return (
    <Editor
      value={value}
      onChange={setValue}
    />
  );
}
```

Notes:
- Default `format` is `"html"`.
- `format` supports `"markdown"` and `"html"`.
- `className` applies classes to the root wrapper (`cn-editor`).
- `editorClassName` applies classes to the WYSIWYG surface only.

## HTML policy

Markdown editing recognizes GitHub alerts automatically. A quote whose first line contains only `[!NOTE]`, `[!TIP]`, `[!IMPORTANT]`, `[!WARNING]` or `[!CAUTION]` keeps its marker when the body is edited. Escaping the brackets in the source keeps the marker literal.

Use the `preserve` prop for template tags in Markdown or HTML:

```tsx
<Editor
  value={value}
  onChange={setValue}
  preserve={["hugo-shortcodes", { start: "[[%", end: "%]]" }]}
/>
```

The Hugo preset keeps each `{{< … >}}` or `{{% … %}}` tag intact, including quoted arguments and line breaks. Surrounding prose stays editable. Multiline Hugo tags within prose and list items keep their paragraph boundaries and list indentation when saved. For simple Liquid expressions and tags, supply both `{ start: "{{", end: "}}" }` and `{ start: "{%", end: "%}" }`. Custom delimiters match literally through the first closing string. Shortcodes can supply Markdown link and image destinations, including `[Docs]({{< ref "docs/intro.md" >}})`. Compact tags such as `{{<highlight go>}}` and escaped tags such as `{{</* note */>}}` are supported. Shortcodes can also appear in link labels. Common compact forms such as `{{<figure src="a.png">}}` and `{{<br>}}` keep their spelling. The editor adds a space after `{{<` for tags or attributes that could activate HTML, such as `{{<button …>}}`. Use source editing for templates containing HTML markup, Liquid raw blocks, or exact spacing around Markdown block elements.

`markdownHtml` uses CSS selectors to control HTML in Markdown and HTML modes:

```tsx
<Editor
  format="markdown"
  value={value}
  onChange={setValue}
  markdownHtml={{
    keep: ["div.callout", "details", "summary", "span.badge", "figure"],
    strip: ["div.legacy-wrapper"],
    drop: [".discard"],
    attributes: ["data-kind"],
  }}
/>
```

- `keep` retains matching supported wrappers. `div`, `section`, `article`, `aside`,
  `details`, and `summary` contain editable editor content; retained `span` elements
  are editable marks. Other permitted browser HTML, such as `figure`, is displayed
  as an atomic fragment; clicking selects it without following links, and double-clicking edits its HTML.
- `strip` replaces a matching element and its descendants with plain text, losing
  nested formatting. Descendants matching `drop` are removed before extracting text.
- `drop` removes a matching element and its contents.
- `attributes` permits additional attributes on retained wrappers/fragments, such
  as `data-kind`. Classes, IDs, and standard link, image, table, list, and details
  attributes are already permitted. Class preservation keeps every class value;
  selectors choose elements, not attribute values.

Precedence is `drop`, then `strip`, then `keep`, then normal Tiptap parsing.
Rules apply to nested elements as well as roots. Scripts, event handlers, inline
styles, unsafe URLs, frames, MathML, and form controls remain forbidden,
including when explicitly matched by `keep`. HTML source, clipboard input, rendered
fragments, and edited fragment output are sanitized with DOMPurify. Source mode
remains a source editor: switching modes alone does not rewrite the stored value;
policy-filtered output is emitted when editing the visual editor.

Controlled values may arrive asynchronously: acknowledgments of earlier emitted
edits do not replace newer typing. Explicit external replacements still reload
the editor content.

Static SVG icons are supported by default in HTML and Markdown, without an extra
option or `keep` selector. Drawing elements and SVG attributes such as `viewBox`,
`fill`, and `stroke` survive. Scripts, events, embedded HTML, animation, links,
external resources, and unsupported SVG elements are removed even with permissive
attribute configuration. Icons are rendered fragments with double-click source
editing. SVG support is for static artwork, not interactive SVG applications.

In Markdown, retained containers serialize their entire contents as HTML. Markdown
inside an explicitly kept container is parsed into supported editor content; output
normalizes that content to HTML. Inline Markdown inside retained spans is supported.
Whitespace, attribute order, and wrapper boundaries can normalize during editing.

HTML comments and unknown capitalized component syntax such as `<Badge text="New" />`
are preserved in Markdown as visible, selectable source items. Double-click to edit
their source. A fragment containing nested comments or components falls back to a
source item for the whole fragment; its interior is not visually editable. These
opaque items are source rather than editable HTML, so nested selector rules are not
applied inside them. Root `strip`/`drop` rules still apply. Source containing unsafe
browser HTML exports as a code literal. HTML-mode source items serialize as escaped
code, not executable components. This is not general MDX support: complex expressions
(such as object-valued props) are not reliably preserved and must stay in source mode.
Shortcode/MDX expression parsing, embeds, arbitrary extensions, and custom CSS are
outside this implementation.

Selector rules run when content enters the visual editor. Rendering and saving do not apply them again. Prefer class or attribute selectors for stable policies: positional selectors can match different children when filtered content is reopened.

The policy is supplied when mounting the editor. Remount when changing its rules.

## Image Workflows

`Editor` supports both pre-uploaded URLs and local file uploads.

- Slash image selector:
  - Return `{ kind: "url", src }` from `onRequestImage` if the image is already uploaded.
  - Return `{ kind: "file", file }` from `onRequestImage` to run optimistic upload flow.
- Paste/drop:
  - Enable with `enableImagePasteDrop`.
  - Provide `onUploadImage` to upload individual files and return the final `{ src }`.
  - For batch uploads, provide `onUploadImages(files, { settle })`. Each paste or drop calls it once. Call `settle(index, { src })` after saving, `settle(index, null)` to skip, or `settle(index, error)` to show a file failure. Returning removes the remaining placeholders.
  - Optional fallback with `imageFallback="data-url"` for base64 insertion.
- Swap behavior:
  - The editor preloads the returned `src` by default. Return a separate `previewSrc` to preload a display URL, or `previewSrc: null` to skip preloading.
  - Once the upload succeeds, the editor saves its permanent `src` even if the preview fails.
- Pending uploads:
  - Use `onPendingUploadsChange` to disable autosave/publish while uploads are in progress.

## Implement Your Own Source Toggle

`Editor` is intentionally focused on rich-text editing. If you need a source view, keep a single shared `value` state and switch between `Editor` and your own text input.

```tsx
import { useState } from "react";
import { Editor } from "@/components/ui/editor";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";

type View = "editor" | "source";

export function EditorWithSourceToggle() {
  const [view, setView] = useState<View>("editor");
  const [value, setValue] = useState("");

  return (
    <Tabs value={view} onValueChange={(next) => setView(next as View)} className="w-full">
      <TabsList>
        <TabsTrigger value="editor">Editor</TabsTrigger>
        <TabsTrigger value="source">Source</TabsTrigger>
      </TabsList>
      <TabsContent value="editor">
        <Editor
          value={value}
          onChange={setValue}
          format="markdown"
        />
      </TabsContent>
      <TabsContent value="source">
        <Textarea
          value={value}
          onChange={(event) => setValue(event.target.value)}
          className="min-h-64 font-mono"
        />
      </TabsContent>
    </Tabs>
  );
}
```

## Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `string` | `""` | Current editor content. |
| `onChange` | `(value: string) => void` | - | Called whenever content changes. |
| `format` | `"markdown" \| "html"` | `"html"` | Parsing and output format. |
| `disabled` | `boolean` | `false` | Disables editing and toolbar actions. |
| `enableImages` | `boolean` | `true` | Enables image-related behaviors (slash command and image actions). |
| `enableImagePasteDrop` | `boolean` | `false` | Enables image file paste and drag/drop insertion. |
| `onRequestImage` | `(ctx) => { kind: "url", src, alt?, title? } \| { kind: "file", file, alt?, title? } \| null \| Promise<...>` | - | Called by Image slash command. Return a URL result for already-uploaded images or a file result for local upload flow. |
| `onUploadImages` | `(files, ctx) => Promise<void>` | - | Handles one group of local images. Takes precedence over `onUploadImage`. |
| `onUploadImage` | `(file, ctx) => { src, previewSrc?, alt?, title? } \| null \| Promise<...>` | - | Upload hook for local files (paste/drop/slash file). |
| `imageFallback` | `"data-url" \| "prompt-url" \| "none"` | `"prompt-url"` | Fallback when no callback inserts an image. |
| `maxImageBytes` | `number` | `1000000` | Max file size used by `"data-url"` fallback. |
| `onPendingUploadsChange` | `(count: number) => void` | - | Receives pending optimistic upload count. |
| `preserve` | `readonly PreserveRule[]` | - | Keeps Hugo shortcode tags or custom delimiter pairs through visual edits. |
| `markdownHtml` | `{ keep?: string[]; strip?: string[]; drop?: string[]; attributes?: string[] }` | - | Controls HTML retention, filtering, and attributes using CSS selectors. |
| `className` | `string` | - | Extra classes for the root wrapper (`cn-editor`). |
| `ariaLabel` | `string` | `"Rich text editor"` | Accessible name of the editable surface. |
| `editorId` | `string` | - | ID of the editable surface. |
| `bindImage` | `(image, src) => (() => void) \| undefined` | - | Attach a display URL and return cleanup, or return undefined to display the saved source. |
| `editorClassName` | `string` | - | Extra classes for the WYSIWYG surface. |
| `...props` | `HTMLAttributes<HTMLDivElement>` | - | Forwarded to the root container. |

### Keeping registry consumers aligned

Edit the modules in `registry/default/editor/`, then update the demo and registry copies:

```sh
npm run sync:html-policy -- ../pagescms
npm run check:html-policy -- ../pagescms
npm run registry:build
```

Passing a CMS checkout also synchronizes its shared image and document modules. Port changes to the localized editor, HTML policy and slash commands manually.

## Browser tests

Install the test browsers with `npx playwright install chromium firefox webkit`, then run `npm test`. The suite runs against Chromium, Firefox, and WebKit. To run one browser, use `npm test -- --project=chromium`.

HTML policy tests cover both HTML and Markdown output, repeated edit/reopen cycles, nested content, selector precedence, attribute filtering, clipboard input, malformed markup, source editing and undo, and malicious HTML. The strict consumer check is `npm run fixture:strict`.

### Snippets

Pass `snippets={[{ label: "Alert", source: '<div class="alert"><h2>Heads up!</h2><section>Your message.</section></div>' }]}` to the editor. Snippets appear in the slash menu and can be searched by label. Their source is parsed, rather than inserted as escaped text, using the field format by default; optional `format: "html" | "markdown"` overrides the input format. Output still uses the editor format. HTML policy and sanitization apply as usual: a snippet does not implicitly keep its wrappers. Insertion replaces the slash query and can be undone. Snippets are unavailable inside table cells.

The slash menu scrolls the selected command into view during keyboard navigation and also supports mouse-wheel scrolling.

Kept `header` and `footer` use the same editable container behavior as `div` and `section`. Direct inline content is normalized into paragraphs; output preserves content and supported attributes, rather than the exact original HTML structure. Editable links retain standard and configured extra attributes through text and URL edits.

Definition lists are visually editable with `html={{ keep: ["dl"] }}`. Their `dt` terms and `dd` descriptions are retained automatically; descriptions accept blocks and nested definition lists, while terms accept inline formatting. Direct description text normalizes into a paragraph. Existing typeset styles cover terms, descriptions, and spacing.

Standalone images support an optional link through the existing Link control. HTML exports `<a><img></a>`; Markdown exports `[![alt](image)](destination)`, or HTML when preserved link-wrapper attributes require it. Image links can be changed or removed without changing the image, and clicks select the image rather than navigate. Destination URLs use the same URI validation as ordinary links.
