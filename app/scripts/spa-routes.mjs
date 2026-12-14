// GitHub Pages has no rewrite rules, so a page reload on /beta/sign-in would 404. After `expo export`, copy dist/index.html
// into one folder per route (dist/sign-in/index.html, ...) so every reload serves the app, which then reads the address itself.
// Dynamic routes ([id]) cannot be listed here and are not covered. Usage: node scripts/spa-routes.mjs [dist-dir]
import { copyFileSync, existsSync, mkdirSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = process.argv[2] ?? join(root, 'dist');
const appDir = join(root, 'src', 'app');
const index = join(dist, 'index.html');
if (!existsSync(index)) throw new Error('missing ' + index + ' (run expo export first)');

const routes = [];
(function walk(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) { walk(p); continue; }
    if (!/\.tsx?$/.test(name) || name.startsWith('_')) continue;
    const route = relative(appDir, p).replace(/\.tsx?$/, '').split(/[\\/]/).filter((s) => !/^\(.*\)$/.test(s)).join('/');
    if (route === 'index' || route.endsWith('/index') || /\[.*\]/.test(route)) continue;
    routes.push(route);
  }
})(appDir);

for (const r of routes) {
  mkdirSync(join(dist, r), { recursive: true });
  copyFileSync(index, join(dist, r, 'index.html'));
}
console.log(`Route fallbacks written: ${routes.length}`);
