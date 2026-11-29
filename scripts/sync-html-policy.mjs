import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const consumer = args.find(arg => !arg.startsWith('--'));
const check = args.includes('--check');

for (const name of ['editor.tsx', 'document.ts', 'blockquote.ts', 'preserve.ts', 'html-policy.ts', 'image.ts',
  'slash-command/commands.ts', 'slash-command/commands-list.tsx', 'slash-command/suggestion.tsx']) {
  const source = readFileSync(resolve(root, 'registry/default/editor', name), 'utf8');
  const targets = [
    resolve(root, 'src/components/ui', name),
    resolve(root, 'public/r/registry/default/editor', name),
  ];
  // The CMS localizes the editor, HTML source prompts, and slash commands.
  if (consumer && ['document.ts', 'blockquote.ts', 'preserve.ts', 'image.ts'].includes(name)) {
    targets.push(resolve(consumer, 'src/components/ui/editor', name));
  }
  for (const target of targets) {
    if (check) {
      if (readFileSync(target, 'utf8') !== source) throw new Error(`Editor copy differs: ${target}`);
    } else {
      writeFileSync(target, source);
    }
  }
}
console.log('Editor copies synchronized or verified.');
