import { expect, test, type Locator } from "@playwright/test";

async function sendImages(editor: Locator, event: "paste" | "drop", names: string[]) {
  await editor.evaluate((element, { event, names }) => {
    const data = new DataTransfer();
    for (const name of names) data.items.add(new File(["image"], name, { type: "image/png" }));
    const rect = element.getBoundingClientRect();
    const input = event === "paste"
      ? new ClipboardEvent(event, { bubbles: true, cancelable: true })
      : new DragEvent(event, { bubbles: true, cancelable: true, clientX: rect.x + 2, clientY: rect.y + 2 });
    Object.defineProperty(input, event === "paste" ? "clipboardData" : "dataTransfer", { value: data });
    element.dispatchEvent(input);
  }, { event, names });
}

for (const event of ["paste", "drop"] as const) {
  test(event + " processes images together and removes skipped and stopped placeholders", async ({ page }) => {
    const names = ["zero.png", "skip.png", "two.png", "failed.png", "stopped.png"];
    await page.goto("/tests/image-upload.html");
    const editor = page.locator(".ProseMirror");
    await sendImages(editor, event, names);
    await expect(page.getByLabel("Calls")).toHaveText(event + " " + names.join(" "));
    await expect(page.getByLabel("Pending")).toHaveText("0");
    await expect(editor.locator("img")).toHaveCount(3);
    expect(await editor.locator("img").evaluateAll(nodes => nodes.map(node => node.getAttribute("alt"))))
      .toEqual(["zero.png", "two.png", "failed.png"]);
    await expect(editor.locator("img[data-upload-error]")).toHaveAttribute("data-upload-error", "Storage unavailable");
    await expect(page.getByLabel("Stored")).toContainText("/zero.png");
    await expect(page.getByLabel("Stored")).toContainText("/two.png");
    await expect(page.getByLabel("Stored")).not.toContainText("blob:");
  });
}

test("the single-file handler still receives each image", async ({ page }) => {
  await page.goto("/tests/image-upload.html?single");
  const editor = page.locator(".ProseMirror");
  await sendImages(editor, "paste", ["first.png", "next.png"]);
  await expect(page.getByLabel("Calls")).toHaveText("first.png; next.png");
  await expect(page.getByLabel("Stored")).toContainText("/next.png");
  await expect(page.getByLabel("Pending")).toHaveText("0");
});

test("the local slash picker uploads the selected file and keeps its alt text", async ({ page }) => {
  await page.goto("/tests/image-upload.html?single");
  const editor = page.locator(".ProseMirror");
  await editor.click();
  await page.keyboard.type("/image");
  await page.keyboard.press("Enter");
  await expect(page.getByLabel("Calls")).toHaveText("picked.png");
  await expect(editor.locator("img")).toHaveAttribute("alt", "Chosen alt");
  await expect(page.getByLabel("Pending")).toHaveText("0");
});
