#!/usr/bin/env node
// Consumer smoke test: packs engine, ui-core and react, installs the tarballs into
// an empty project (plus react and react-dom, which react needs as peers), then
// imports each package the way a user would and renders a card to HTML.
// Run `npm run build` first. Needs network access for react and react-dom.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const packages = ['engine', 'ui-core', 'react'];
const run = (cmd, args, cwd) => execFileSync(cmd, args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] });

const root = mkdtempSync(join(tmpdir(), 'cp-smoke-'));
const packDir = join(root, 'tarballs');
const appDir = join(root, 'app');
mkdirSync(packDir);
mkdirSync(appDir);

try {
  const tarballs = packages.map((name) => {
    const [info] = JSON.parse(run('npm', ['pack', '--json', '--ignore-scripts', '--pack-destination', packDir], `packages/${name}`));
    console.log(`packed ${info.name}@${info.version}`);
    return join(packDir, info.filename);
  });

  const reactRange = JSON.parse(readFileSync('package.json', 'utf8')).devDependencies.react;
  writeFileSync(join(appDir, 'package.json'), JSON.stringify({ name: 'smoke', private: true, type: 'module' }));
  run('npm', ['install', '--no-audit', '--no-fund', ...tarballs, `react@${reactRange}`, `react-dom@${reactRange}`], appDir);

  writeFileSync(join(appDir, 'smoke.mjs'), `
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createRandom, standardDeck } from '@couchpotatoes/engine';
import * as uiCore from '@couchpotatoes/ui-core';
import { Card, cardLabel } from '@couchpotatoes/react';

const deck = standardDeck();
assert.equal(deck.length, 52);
assert.equal(typeof createRandom(1).next, 'function');
assert.ok(Object.keys(uiCore).length > 0, 'ui-core exports nothing');
const html = renderToStaticMarkup(createElement(Card, { card: deck[0] }));
assert.ok(html.includes(cardLabel(deck[0])), 'Card did not render its label: ' + html);
createRequire(import.meta.url).resolve('@couchpotatoes/react/styles.css');
console.log('smoke ok');
`);
  process.stdout.write(run('node', ['smoke.mjs'], appDir));
} finally {
  rmSync(root, { recursive: true, force: true });
}
