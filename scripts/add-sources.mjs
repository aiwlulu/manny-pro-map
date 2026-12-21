// Add new Manny articles and episodes from a plan file: sources.yaml entries, company references,
// the people index and, with a release, the version and CHANGELOG section. Bibliographic data only.
//   node scripts/add-sources.mjs plan.json [--dry-run]
// plan: { sources: [{ id, kind, column?, title, date, url, companies: [id], people?: [name] }],
//         release?: { bump: 'minor' | 'patch' | 'none' (add notes to the newest section), date: 'YYYY-MM-DD', notes: { 資料: [line], 修正?: [line], 改善?: [line] } } }
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { parse } from 'yaml';

const [file, flag] = process.argv.slice(2);
if (!file) { console.error('usage: node scripts/add-sources.mjs plan.json [--dry-run]'); process.exit(2); }
const dry = flag === '--dry-run';
const plan = JSON.parse(readFileSync(file, 'utf8'));
const KINDS = ['pro', 'pro-podcast', 'podcast'];
const fail = (message) => { console.error(message); process.exit(1); };
const quote = (text) => JSON.stringify(String(text));
const writes = new Map();
const read = (path) => writes.get(path) ?? readFileSync(path, 'utf8');

const known = parse(readFileSync('data/sources.yaml', 'utf8')) ?? [];
const ids = new Set(known.map((s) => s.id)), urls = new Set(known.map((s) => s.url));
const fresh = [];
for (const s of plan.sources ?? []) {
  if (!s.id || !s.title || !s.url || !KINDS.includes(s.kind)) fail(`${s.id ?? s.title}: needs id, title, url and a kind of ${KINDS.join(' | ')}`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s.date) || new Date(s.date).toISOString().slice(0, 10) !== s.date) fail(`${s.id}: date must be a real YYYY-MM-DD`);
  if (!s.companies?.length && !s.people?.length) fail(`${s.id}: list at least one company or person, or the build drops it`);
  for (const c of s.companies ?? []) if (!existsSync(`data/companies/${c}.yaml`)) fail(`${s.id}: no data/companies/${c}.yaml; add the company first`);
  if (ids.has(s.id) || urls.has(s.url)) { console.log(`skip ${s.id}: already in sources.yaml`); continue; }
  ids.add(s.id); urls.add(s.url); fresh.push(s);
}

// Newest first, under the header comment.
fresh.sort((a, b) => b.date.localeCompare(a.date));
if (fresh.length) {
  const text = read('data/sources.yaml'), cut = text.indexOf('\n') + 1;
  const block = fresh.map((s) => [`- id: ${quote(s.id)}`, `  kind: ${s.kind}`, ...(s.column ? [`  column: ${s.column}`] : []),
    `  title: ${quote(s.title)}`, `  date: ${s.date}`, `  url: ${s.url}`].join('\n') + '\n').join('');
  writes.set('data/sources.yaml', text.slice(0, cut) + block + text.slice(cut));
}
// A company lists its newest source first.
for (const s of [...fresh].reverse()) for (const c of s.companies ?? []) {
  const path = `data/companies/${c}.yaml`, text = read(path);
  if ((parse(text).sources ?? []).includes(s.id)) continue;
  if (!/^sources:\s*$/m.test(text)) fail(`${path}: no block-style "sources:" list to add ${s.id} to`);
  writes.set(path, text.replace(/^sources:\s*$/m, `sources:\n  - ${quote(s.id)}`));
}
const people = JSON.parse(read('data/people-sources.json'));
let peopleChanged = false;
for (const s of fresh) for (const name of s.people ?? []) {
  if ((people[name] ??= []).includes(s.id)) continue;
  people[name].unshift(s.id); peopleChanged = true;
}
if (peopleChanged) writes.set('data/people-sources.json', JSON.stringify(Object.fromEntries(Object.entries(people).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))), null, 1) + '\n');

if (plan.release) {
  const { bump, date, notes } = plan.release;
  const pkg = JSON.parse(read('package.json'));
  const [major, minor, patch] = pkg.version.split('.').map(Number);
  const log = read('CHANGELOG.md');
  if (bump === 'none') {
    // The version was already opened by an earlier, still unpublished batch: add the lines to its section.
    const start = log.indexOf('\n## ['), end = log.indexOf('\n## [', start + 1);
    let top = log.slice(start, end < 0 ? undefined : end);
    for (const [head, lines] of Object.entries(notes)) {
      if (!lines?.length) continue;
      const text = lines.map((l) => `- ${l}`).join('\n') + '\n';
      top = top.includes(`\n### ${head}\n`) ? top.replace(`\n### ${head}\n`, `\n### ${head}\n${text}`) : top.replace(/\n*$/, `\n\n### ${head}\n${text}`);
    }
    writes.set('CHANGELOG.md', log.slice(0, start) + top + (end < 0 ? '' : log.slice(end)));
    console.log(`notes added to ${pkg.version}`);
  } else {
  const next = bump === 'minor' ? `${major}.${minor + 1}.0` : bump === 'patch' ? `${major}.${minor}.${patch + 1}` : fail('release.bump must be minor, patch or none');
  if (log.includes(`## [${next}]`)) fail(`CHANGELOG already has ${next}`);
  const at = log.indexOf('\n## [');
  const section = `\n## [${next}] - ${date}\n` + Object.entries(notes).filter(([, lines]) => lines?.length).map(([head, lines]) => `\n### ${head}\n${lines.map((l) => `- ${l}`).join('\n')}\n`).join('');
  writes.set('CHANGELOG.md', log.slice(0, at) + section + log.slice(at));
  writes.set('package.json', read('package.json').replace(`"version": "${pkg.version}"`, `"version": "${next}"`));
  // The lock file repeats the version at the top and in the root package.
  writes.set('package-lock.json', read('package-lock.json').replace(new RegExp(`("name": "${pkg.name}",\\s+"version": ")${pkg.version.replaceAll('.', '\\.')}"`, 'g'), `$1${next}"`));
  console.log(`release ${pkg.version} -> ${next}`);
  }
}
for (const [path, text] of writes) { if (!dry) writeFileSync(path, text); console.log(`${dry ? 'would write' : 'wrote'} ${path}`); }
console.log(`${fresh.length} new source(s)${dry ? ' (dry run)' : '; run npm run build to validate'}`);
