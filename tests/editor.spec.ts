import { expect, test } from "@playwright/test";

const imageSource =
  "![](</api/media-preview/pagescms/Test/main/default/src/uploads/something%20new/image%20(1).jpg>)\n\nHELLO";

test("keeps image destinations valid through editing and source round trips", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("tab", { name: "Source" }).click();
  await page.getByRole("textbox").fill(imageSource);
  await page.getByRole("tab", { name: "Editor" }).click();

  const editor = page.locator(".ProseMirror");
  await expect(editor.locator("img")).toHaveCount(1);
  await editor.press("Enter");
  await editor.pressSequentially("X");
  await expect(editor.locator("img")).toHaveCount(1);

  await page.getByRole("tab", { name: "Source" }).click();
  await expect(page.getByRole("textbox")).toHaveValue(
    "X\n\n![](</api/media-preview/pagescms/Test/main/default/src/uploads/something%20new/image%20(1).jpg>)\n\nHELLO",
  );

  await page.getByRole("tab", { name: "Editor" }).click();
  await expect(page.locator(".ProseMirror img")).toHaveCount(1);
});

test("shows a placeholder only on the active empty paragraph", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("tab", { name: "Source" }).click();
  await page.getByRole("textbox").fill(imageSource);
  await page.getByRole("tab", { name: "Editor" }).click();

  const editor = page.locator(".ProseMirror");
  await editor.press("Enter");
  await editor.press("Enter");
  await editor.press("Enter");

  await expect(
    editor.locator('.is-empty[data-placeholder="Press \'/\' for commands"]'),
  ).toHaveCount(1);
});

test("opens slash commands without rolling back typed input", async ({ page }) => {
  await page.goto("/");

  const editor = page.locator(".ProseMirror");
  await editor.press("Enter");
  await editor.pressSequentially("/Image");

  await expect(page.getByRole("button", { name: "Image", exact: true })).toBeVisible();
  await expect(editor).toContainText("/Image");
});


test("does not emit content changes when mounting or remounting the editor", async ({ page }) => {
  const original = "![Photo](</photo.png>)\n\nUntouched\n";
  await page.goto("/");
  await page.getByRole("tab", { name: "Source" }).click();
  await page.getByRole("textbox").fill(original);
  await page.getByRole("tab", { name: "Editor" }).click();
  await expect(page.locator(".ProseMirror img")).toHaveCount(1);
  await page.getByRole("tab", { name: "Source" }).click();
  await expect(page.getByRole("textbox")).toHaveValue(original);
  await page.getByRole("tab", { name: "Editor" }).click();
  await expect(page.locator(".ProseMirror img")).toHaveCount(1);
  await page.getByRole("tab", { name: "Source" }).click();
  await expect(page.getByRole("textbox")).toHaveValue(original);
  await page.getByRole("tab", { name: "Editor" }).click();
  await page.locator(".ProseMirror").fill("An actual edit");
  await page.getByRole("tab", { name: "Source" }).click();
  await expect(page.getByRole("textbox")).toHaveValue(/An actual edit/);
});

test("preserves literal numbered paragraphs, lists, and code through two visual edits", async ({ page }) => {
  const markdown = ["1\\) First point", "12\\. Another point", "1. Real list", "```\n1) code\n```", "Tail"].join("\n\n");
  await page.goto("/");
  await page.getByRole("tab", { name: "Source" }).click();
  await page.getByRole("textbox").fill(markdown);
  for (let pass = 1; pass <= 2; pass++) {
    await page.getByRole("tab", { name: "Editor" }).click();
    const surface = page.locator(".ProseMirror");
    await expect(surface.locator(":scope > p").first()).toHaveText("1) First point");
    await expect(surface.locator(":scope > p").nth(1)).toHaveText("12. Another point");
    await expect(surface.locator("ol > li")).toHaveText("Real list");
    await expect(surface.locator("pre code")).toHaveText("1) code");
    await surface.locator("p").last().click();
    await page.keyboard.press("End");
    await page.keyboard.type("!");
    await page.getByRole("tab", { name: "Source" }).click();
    await expect(page.getByRole("textbox")).toHaveValue(markdown + "!".repeat(pass));
  }
});

test("preserves Hugo tags and custom template delimiters through two visual edits", async ({ page }) => {
  const source = [
    '{{< embed\nurl="https://example.org/photos/"\ntitle="Photo >}} gallery"\n>}}',
    "Before {{% note %}}text{{% /note %}} and [[% *literal* %]] after.",
    "{{<highlight go>}}fmt.Println(1){{</highlight>}}",
    "{{</* note */>}}",
    'Before multiline\n{{< embed\n\nurl="x"\n>}}\nAfter multiline',
    '{{<figure src="a.png">}} {{<br>}}',
    'Left\n{{< embed\nurl="x"\n>}}\n\nRight',
    'Left\n\n{{< embed\nurl="x"\n>}}\nRight',
    '- Before\n  {{< embed\n  url="x"\n  >}}\n  After\n- Next',
    '{{< details summary="More" >}}\nHidden **text**\n{{< /details >}}',
    '[{{< icon "x" >}} Docs]({{< ref "a.md" >}})',
    '[Docs {{< icon "y" >}}](/local) and [{{< icon "z" >}}](/only)',
    '{{<button label="Docs">}}',
    '[**Docs**]({{< ref "docs/intro.md" >}}) and [Intro]({{<relref "docs/intro.md">}}#intro "Intro")',
    '![Alt]({{< asset "a.png" >}})',
    "Tail",
  ].join("\n\n");
  await page.goto("/");
  await page.getByRole("tab", { name: "Source" }).click();
  await page.getByRole("textbox").fill(source);
  for (let edit = 1; edit <= 2; edit++) {
    await page.getByRole("tab", { name: "Editor" }).click();
    await expect(page.locator(".ProseMirror [data-editor-template]")).toHaveCount(19);
    await expect(page.locator(".ProseMirror a > [data-editor-template]")).toHaveCount(3);
    await expect(page.getByRole("link", {name: "Docs", exact: true})).toHaveAttribute("href", '{{< ref "docs/intro.md" >}}');
    await expect(page.locator(".ProseMirror img[alt=Alt]")).toHaveCount(1);
    await page.locator(".ProseMirror p").last().click();
    await page.keyboard.press("End");
    await page.keyboard.type("!");
    await page.getByRole("tab", { name: "Source" }).click();
    await expect(page.getByRole("textbox")).toHaveValue(source.replace("{{<button", "{{< button") + "!".repeat(edit));
  }
});

test("preserves GitHub alerts and literal markers while editing their quoted bodies", async ({ page }) => {
  const kinds = ["NOTE", "TIP", "IMPORTANT", "WARNING", "CAUTION"];
  const alerts = kinds.map(kind => `> [!${kind}]\n> **First** paragraph.\n>\n> Second paragraph.`);
  const literals = ["> \\[!NOTE\\]\n> Literal quote.", "> Ordinary quote\n> \\[!TIP\\]", "```\n> [!CAUTION]\n```"];
  const initial = [...alerts, ...literals, "Tail"].join("\n\n");
  const source = page.getByRole("tab", { name: "Source" });
  await page.goto("/");
  await source.click();
  const input = page.getByRole("textbox");
  await input.fill(initial);
  for (let pass = 1; pass <= 2; pass++) {
    await page.getByRole("tab", { name: "Editor" }).click();
    const surface = page.locator(".ProseMirror");
    await expect(surface.locator("blockquote strong")).toHaveCount(5);
    await surface.getByText("Second paragraph." + "!".repeat(pass - 1), {exact:true}).first().click();
    await page.keyboard.press("End");
    await page.keyboard.type("!");
    await source.click();
    await expect(input).toHaveValue(initial.replace("Second paragraph.", "Second paragraph." + "!".repeat(pass)));
  }
});
