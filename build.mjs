import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const read = (path) => readFile(new URL(path, import.meta.url), 'utf8');
const [template, css, license, bundle] = await Promise.all([
  read('./src/index.html'),
  read('./src/style.css'),
  read('./node_modules/three/LICENSE'),
  build({
    absWorkingDir: fileURLToPath(new URL('.', import.meta.url)),
    entryPoints: ['src/main.js'],
    bundle: true,
    format: 'iife',
    platform: 'browser',
    target: 'es2020',
    minify: true,
    write: false,
  }),
]);

const script = bundle.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const html = template.replace('<!-- STYLES -->', () => `<style>\n${css}</style>`)
  .replace('<!-- GAME -->', () => `<!--\n${license}-->\n<script>${script}</script>`);
await writeFile(new URL('./the mural.html', import.meta.url), html.replace(/[ \t]+$/gm, ''));
console.log(`the mural.html · ${Math.round(Buffer.byteLength(html) / 1024)} KB`);
