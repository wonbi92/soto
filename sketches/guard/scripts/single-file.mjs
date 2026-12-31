// Folds the Vite build into the one file dist/index.html and drops the rest.
import { readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const dist = join(import.meta.dirname, '../dist');
const assets = readdirSync(join(dist, 'assets'));
const read = (ext) => readFileSync(join(dist, 'assets', assets.find((name) => name.endsWith(ext))), 'utf8');
const js = read('.js');
const css = read('.css');
if (/<\/script/i.test(js) || /<\/style/i.test(css)) throw new Error('asset contains a closing tag');

const html = readFileSync(join(dist, 'index.html'), 'utf8')
  .replace(/<script type="module"[^>]*><\/script>\s*/, '')
  .replace(/<link rel="stylesheet"[^>]*>\s*/, '')
  .replace('</head>', () => `<style>${css}</style>\n  </head>`)
  .replace('</body>', () => `<script type="module">${js}</script>\n  </body>`);
writeFileSync(join(dist, 'index.html'), html);
rmSync(join(dist, 'assets'), { recursive: true });
console.log(`dist/index.html ${html.length} characters`);
