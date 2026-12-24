// Compiles Crimson Heirloom Tailwind CSS v4 locally with zero external CDNs.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import postcss from 'postcss';
import tailwindcss from '@tailwindcss/postcss';

const here = dirname(fileURLToPath(import.meta.url));
const inputPath = join(here, 'src', 'input.css');
const outputPath = join(here, 'public', 'styles.css');

const source = await readFile(inputPath, 'utf8');
const result = await postcss([tailwindcss()]).process(source, {
  from: inputPath,
  to: outputPath,
});

await mkdir(dirname(outputPath), { recursive: true });
await writeFile(outputPath, result.css, 'utf8');
console.log('Built', outputPath, '(' + Buffer.byteLength(result.css) + ' bytes)');
