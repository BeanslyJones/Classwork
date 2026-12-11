#!/usr/bin/env node
// Fails if any tracked document is missing from docs/INDEX.md, or if the index names a file that no longer exists.
// Run from anywhere: node tools/check-doc-index.js   (no dependencies; takes about a second)
'use strict';
const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
// What counts as a document, and what is left out (vendor code, installed tools, old builds).
const INCLUDE = /\.(md|txt)$/i;
const EXCLUDE = /(^|\/)(node_modules|third-party|legacy)\/|^\.claude\/|LICENSE/i;
const files = execSync('git ls-files', { cwd: root, encoding: 'utf8' }).split('\n')
  .filter(f => f && INCLUDE.test(f) && !EXCLUDE.test(f));
const indexPath = path.join(root, 'docs', 'INDEX.md');
if (!fs.existsSync(indexPath)) { console.error('docs/INDEX.md is missing'); process.exit(1); }
const index = fs.readFileSync(indexPath, 'utf8');
const listed = new Set([...index.matchAll(/`([^`]+\.(?:md|txt))`/gi)].map(m => m[1]));
const missing = files.filter(f => !listed.has(f));
const gone = [...listed].filter(f => f.includes('/') && !fs.existsSync(path.join(root, f)));
if (missing.length) console.error('Not in docs/INDEX.md (' + missing.length + '):\n  ' + missing.join('\n  '));
if (gone.length) console.error('In docs/INDEX.md but not on disk (' + gone.length + '):\n  ' + gone.join('\n  '));
if (missing.length || gone.length) process.exit(1);
console.log('docs/INDEX.md covers all ' + files.length + ' documents.');
