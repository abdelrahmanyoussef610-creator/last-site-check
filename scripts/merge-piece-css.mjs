#!/usr/bin/env node
/* Fold the CSS for the newly added pieces into dg/piececss.js, which is the one
   place the gallery and the generated piece pages read per-piece CSS from.
   Blocks in dg/new-pieces.css are separated by "/* == id == *\/" lines.
   Run: node scripts/merge-piece-css.mjs */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = readFileSync(join(root, 'dg/new-pieces.css'), 'utf8');
const map = {};
const parts = src.split(/\/\* == ([a-z0-9-]+) == \*\//i);
for (let i = 1; i < parts.length; i += 2) map[parts[i]] = parts[i + 1].trim();
const file = join(root, 'dg/piececss.js');
const current = readFileSync(file, 'utf8');
const obj = eval('(' + current.replace(/^window\.DGP_CSS\s*=\s*/, '').replace(/;\s*$/, '') + ')');
let added = 0;
for (const k of Object.keys(map)) { if (!obj[k]) added++; obj[k] = map[k]; }
writeFileSync(file, 'window.DGP_CSS = ' + JSON.stringify(obj, null, 0) + ';\n');
console.log('piece css: ' + Object.keys(map).length + ' blocks, ' + added + ' new, ' + Object.keys(obj).length + ' total');
