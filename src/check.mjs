// npm run check: every address inside the site leads to a file, every script parses. Exits with 1 and a list if not.
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, normalize } from 'node:path';

const files = (function walk(dir) {
  return readdirSync(dir).filter(n => !/^(\.|node_modules$|src$)/.test(n)).flatMap(n => { const p = join(dir, n); return statSync(p).isDirectory() ? walk(p) : [p]; });
})('.');
const wrong = [];
for (const file of files.filter(f => /\.(html|css|js)$/.test(f))) {
  const text = readFileSync(file, 'utf8');
  const found = [...text.matchAll(/(?:href|src)=["']([^"'$]+)["']|url\(["']?([^"')$]+)["']?\)|\b(?:file|url|src): ["']([^"']+)["']|url=([^"']+)"/g)].map(m => m[1] ?? m[2] ?? m[3] ?? m[4]);
  for (const link of found) {
    if (/^(https?:|data:|mailto:|blob:|#)/.test(link) || /xxxx|[^\x00-\x7f]/.test(link) || link.includes('...')) continue;
    const path = link.split(/[?#]/)[0];
    if (!path) continue;
    const target = normalize(path.startsWith('/') ? `.${path}` : join(dirname(file), path));
    if (!existsSync(target) || (statSync(target).isDirectory() && !existsSync(join(target, 'index.html')))) wrong.push(`${file}: ${link}`);
  }
}
for (const file of files.filter(f => f.endsWith('.js'))) {
  const isModule = file.startsWith('lab/'); // loaded with type="module"
  try { execFileSync(process.execPath, isModule ? ['--input-type=module', '--check'] : ['--check', file], { input: isModule ? readFileSync(file) : undefined, stdio: 'pipe' }); } catch (e) { wrong.push(`${file}: ${String(e.stderr).split('\n').find(l => /Error/.test(l))}`); }
}
console.log(wrong.length ? wrong.join('\n') : `${files.length} files, all links lead somewhere, all scripts parse`);
process.exit(wrong.length ? 1 : 0);
