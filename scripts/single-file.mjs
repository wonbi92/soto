// Bundles the Vite build into one HTML file (dist/artifact/index.html) for hosts that take a single page.
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';

const assets = readdirSync('dist/assets');
const read = (ext) => readFileSync(`dist/assets/${assets.find((name) => name.endsWith(ext))}`, 'utf8');
const js = read('.js');
const css = read('.css');
if (/<\/script/i.test(js) || /<\/style/i.test(css)) throw new Error('asset contains a closing tag');

const html = readFileSync('dist/index.html', 'utf8')
  .replace(/<script type="module"[^>]*><\/script>\s*/, '')
  .replace(/<link rel="stylesheet"[^>]*>\s*/, '')
  .replace('</head>', () => `<style>${css}</style>\n  </head>`)
  .replace('</body>', () => `<script type="module">${js}</script>\n  </body>`);

mkdirSync('dist/artifact', { recursive: true });
writeFileSync('dist/artifact/index.html', html);
console.log(`dist/artifact/index.html ${html.length} bytes`);
