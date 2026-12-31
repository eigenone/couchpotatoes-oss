#!/usr/bin/env node
// Checks that each publishable package would ship what a consumer needs: built
// output, type declarations, every file its `exports` points at, a README and a
// LICENSE, and nothing from src/ or test/ (except files listed in `files`).
// Run `npm run build` first. Uses `npm pack --dry-run`, so nothing is written.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const packages = ['engine', 'ui-core', 'react'];
let failures = 0;
const fail = (pkg, msg) => { failures++; console.error(`${pkg}: ${msg}`); };

function exportTargets(value) {
  if (typeof value === 'string') return [value];
  return Object.values(value ?? {}).flatMap(exportTargets);
}

for (const name of packages) {
  const dir = `packages/${name}`;
  const manifest = JSON.parse(readFileSync(`${dir}/package.json`, 'utf8'));
  const [info] = JSON.parse(
    execFileSync('npm', ['pack', '--dry-run', '--json', '--ignore-scripts'], { cwd: dir, encoding: 'utf8' }),
  );
  const shipped = new Set(info.files.map((f) => f.path));

  for (const required of ['README.md', 'LICENSE', 'package.json']) {
    if (!shipped.has(required)) fail(manifest.name, `${required} is not in the tarball`);
  }
  for (const target of [manifest.main, manifest.types, ...exportTargets(manifest.exports)]) {
    if (target && !shipped.has(target.replace(/^\.\//, ''))) {
      fail(manifest.name, `${target} is referenced by package.json but not in the tarball (did you run npm run build?)`);
    }
  }
  for (const path of shipped) {
    if (/^(test|src)\//.test(path) && !manifest.files.includes(path)) {
      fail(manifest.name, `${path} should not be published`);
    }
  }
  if (manifest.publishConfig?.access !== 'public') {
    fail(manifest.name, 'publishConfig.access must be "public" for a scoped package');
  }
  console.log(`${manifest.name}@${manifest.version}: ${shipped.size} files, ${info.size} bytes packed`);
}

if (failures) process.exit(1);
