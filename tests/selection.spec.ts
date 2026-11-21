import { expect, test } from '@playwright/test';

for (const theme of ['light', 'dark'] as const) {
  test(`${theme} modifier-click selects a readable paragraph without changing its content`, async ({ page }) => {
    await page.addInitScript(value => localStorage.setItem('pages-editor-theme', value), theme);
    await page.goto('/');
    await page.getByRole('tab', { name: 'Source' }).click();
    const source = 'A selectable paragraph with **bold text**.\n\nAnother paragraph.';
    await page.getByRole('textbox').fill(source);
    await page.getByRole('tab', { name: 'Editor' }).click();
    const paragraph = page.locator('.ProseMirror p').first();
    await paragraph.click({ modifiers: ['ControlOrMeta'] });
    await expect(paragraph).toHaveClass(/ProseMirror-selectednode/);
    const colors = await paragraph.evaluate(element => ({
      text: getComputedStyle(element).color,
      selectedText: getComputedStyle(element, '::selection').color,
    }));
    expect(colors.selectedText).toBe(colors.text);
    await page.getByRole('tab', { name: 'Source' }).click();
    await expect(page.getByRole('textbox')).toHaveValue(source);
  });
}
