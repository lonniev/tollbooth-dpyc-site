import { mkdirSync, readFileSync, writeFileSync } from 'fs';
import { dirname, resolve } from 'path';
import { pathToFileURL } from 'url';

const root = resolve(import.meta.dirname, '..');
const template = readFileSync(resolve(root, 'dist/index.html'), 'utf8');
const site = await import(pathToFileURL(resolve(root, 'dist-ssr/entry-server.js')).href);

const attr = (value) => value.replaceAll('&', '&amp;').replaceAll('"', '&quot;');
const text = (value) => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;');

function applyHead(html, route) {
  if (route.path === '/') return html;
  const canon = attr(site.canonicalUrl(route));
  const description = attr(route.description);
  const title = text(route.title);
  return html
    .replace(/<title>[^<]*<\/title>/, `<title>${title}</title>`)
    .replace(/<meta name="description" content="[^"]*"\s*\/?>/, `<meta name="description" content="${description}" />`)
    .replace(/<link rel="canonical" href="[^"]*"\s*\/?>/, `<link rel="canonical" href="${canon}" />`)
    .replace(/<meta property="og:title" content="[^"]*"\s*\/?>/, `<meta property="og:title" content="${attr(route.title)}" />`)
    .replace(/<meta property="og:description" content="[^"]*"\s*\/?>/, `<meta property="og:description" content="${description}" />`)
    .replace(/<meta property="og:url" content="[^"]*"\s*\/?>/, `<meta property="og:url" content="${canon}" />`)
    .replace(/<meta name="twitter:title" content="[^"]*"\s*\/?>/, `<meta name="twitter:title" content="${attr(route.title)}" />`)
    .replace(/<meta name="twitter:description" content="[^"]*"\s*\/?>/, `<meta name="twitter:description" content="${description}" />`);
}

function writeHtml(path, html) {
  const file = path === '/' ? resolve(root, 'dist/index.html') : resolve(root, 'dist', path.slice(1), 'index.html');
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, html);
}

for (const route of site.ROUTES) {
  const body = site.render(route.path);
  const html = applyHead(template.replace('<div id="root"></div>', `<div id="root">${body}</div>`), route);
  writeHtml(route.path, html);
}

const missingBody = site.render('/does-not-exist');
let missing = applyHead(
  template.replace('<div id="root"></div>', `<div id="root">${missingBody}</div>`),
  { ...site.NOT_FOUND, path: '/404' },
);
if (!missing.includes('name="robots"')) {
  missing = missing.replace('</head>', '    <meta name="robots" content="noindex" />\n  </head>');
}
writeFileSync(resolve(root, 'dist/404.html'), missing);

const admin = template
  .replace(/<title>[^<]*<\/title>/, '<title>Admin — Tollbooth DPYC</title>')
  .replace(/<link rel="canonical" href="[^"]*"\s*\/?>/, '<link rel="canonical" href="https://tollbooth-dpyc.com/admin" />')
  .replace('</head>', '    <meta name="robots" content="noindex, nofollow" />\n  </head>');
mkdirSync(resolve(root, 'dist/admin'), { recursive: true });
writeFileSync(resolve(root, 'dist/admin/index.html'), admin);
for (const setting of site.ADMIN_SETTINGS) {
  const file = resolve(root, 'dist', setting.path.slice(1), 'index.html');
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, admin);
}

const urls = [
  ...site.ROUTES.map((route) => site.canonicalUrl(route)),
  'https://tollbooth-dpyc.com/pricing-studio/privacy',
  'https://tollbooth-dpyc.com/pricing-studio/support',
  'https://tollbooth-dpyc.com/llms.txt',
];
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((loc) => `  <url><loc>${loc}</loc></url>`).join('\n')}
</urlset>
`;
writeFileSync(resolve(root, 'dist/sitemap.xml'), sitemap);
console.log(`prerendered ${site.ROUTES.length} routes`);
