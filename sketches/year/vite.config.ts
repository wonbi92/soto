import { defineConfig, type Plugin } from 'vite';

/** Puts the script and the styles into the page: one file, nothing to load. */
const single: Plugin = {
  name: 'single-file',
  enforce: 'post',
  generateBundle(_, bundle) {
    const page = bundle['index.html'];
    if (page?.type !== 'asset') throw new Error('no page');
    let html = String(page.source).replace(/<script type="module"[^>]*><\/script>\s*/, '').replace(/<link rel="stylesheet"[^>]*>\s*/, '');
    for (const [name, file] of Object.entries(bundle)) {
      if (file === page) continue;
      const text = file.type === 'chunk' ? file.code : String(file.source);
      if (/<\/(script|style)/i.test(text)) throw new Error('asset contains a closing tag');
      html = file.type === 'chunk'
        ? html.replace('</body>', () => `<script type="module">${text}</script>\n  </body>`)
        : html.replace('</head>', () => `<style>${text}</style>\n  </head>`);
      delete bundle[name];
    }
    page.source = html;
  },
};

export default defineConfig({ root: import.meta.dirname, base: './', build: { outDir: 'dist', emptyOutDir: true, modulePreload: false }, plugins: [single] });
