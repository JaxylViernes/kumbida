/**
 * After `vite build`: write a real HTML page for every shared link in
 * share-pages.json, each with its own Open Graph tags.
 *
 * Why: GitHub Pages answers unknown paths (like /i/generose) with 404.html
 * and an HTTP 404 status. Browsers still show the app, but Messenger and
 * Facebook refuse to build a preview card for a 404. A real file at
 * /i/generose/index.html answers 200 with the right title and picture.
 *
 * The tags need absolute addresses: SITE_URL, else Render's RENDER_EXTERNAL_URL, else the live domain (kumbidainvitations.com).
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

// SITE_URL if set; Render sets RENDER_EXTERNAL_URL during its builds (so the onrender.com copy keeps working); else the live domain
const SITE = (process.env.SITE_URL || process.env.RENDER_EXTERNAL_URL || 'https://kumbidainvitations.com/').replace(/\/?$/, '/');
const cfg = JSON.parse(readFileSync('share-pages.json', 'utf8'));
const shell = readFileSync('dist/index.html', 'utf8');

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function render({ title, description, image, width, height, noindex }, url) {
  const img = SITE + image.replace(/^\//, '');
  const tags = [
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="Kumbida" />`,
    `<meta property="og:url" content="${esc(url)}" />`,
    `<meta property="og:image" content="${esc(img)}" />`,
    `<meta property="og:image:secure_url" content="${esc(img)}" />`,
    width ? `<meta property="og:image:width" content="${width}" />` : '',
    height ? `<meta property="og:image:height" content="${height}" />` : '',
    `<meta property="og:image:alt" content="${esc(title)}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${esc(title)}" />`,
    `<meta name="twitter:description" content="${esc(description)}" />`,
    `<meta name="twitter:image" content="${esc(img)}" />`,
    noindex ? `<meta name="robots" content="noindex, nofollow" />` : '',
  ].filter(Boolean);
  return shell
    .replace(/<title>[^<]*<\/title>/, `<title>${esc(title)}</title>`)
    .replace(/<meta name="description" content="[^"]*" \/>/, `<meta name="description" content="${esc(description)}" />`)
    .replace(/<meta property="og:title" content="[^"]*" \/>/, `<meta property="og:title" content="${esc(title)}" />`)
    .replace(/<meta property="og:description" content="[^"]*" \/>/, `<meta property="og:description" content="${esc(description)}" />`)
    .replace('</head>', `    ${tags.join('\n    ')}\n  </head>`);
}

const write = (file, html) => {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, html);
};

write('dist/index.html', render(cfg.site, SITE));
for (const p of cfg.pages) {
  const path = p.path.replace(/^\/|\/$/g, '');
  write(join('dist', path, 'index.html'), render(p, `${SITE}${path}/`));
}
console.log(`share pages: ${cfg.pages.length} written for ${SITE}`);
