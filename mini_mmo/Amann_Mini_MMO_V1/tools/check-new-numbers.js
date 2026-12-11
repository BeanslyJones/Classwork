#!/usr/bin/env node
// AMANN ASSAULT - build 69: the new-numbers check.  [OURS - gap-fill]
//
// Rule 14 (docs/CORE_RULES.md): nothing is hard-coded; every count, size, limit, timeout, rate and threshold is a setting.
// This check stops NEW bare numbers creeping into the game code while the old ones are moved out, build by build.
//
// What it does: scans every .js file under prototypes/ and ops/ and counts the "qualifying" numeric literals in each file.
// tools/new-numbers-baseline.json holds today's count per file. The check FAILS only when a file has MORE qualifying literals
// than its baseline count, or a file that is not in the baseline has any. Counts may go down freely.
//
// Usage (from the code root, mini_mmo/Amann_Mini_MMO_V1):
//   node tools/check-new-numbers.js                  check every file against the baseline (exit 1 on a new literal)
//   node tools/check-new-numbers.js --changed        only files git reports as changed or new (fast pre-commit use)
//   node tools/check-new-numbers.js --write-baseline write the baseline from today's counts (use it to ratchet DOWN after
//                                                    numbers moved into settings; review the diff, a rise means new numbers)
//   node tools/check-new-numbers.js --list FILE      print every qualifying literal in one file (line, value)
// Fix a failure by reading the number through the settings registry (AmannSettings.get('name') with a default in
// prototypes/shared/setting-defaults.js). Do not raise the baseline to make a failure go away.
//
// Excluded (inventory rules, docs/SETTINGS_INVENTORY_2026-12-11.md): node_modules, third-party, docs, egm-notes, *.min.js,
//   *.test.js, JSON data packs (only .js is scanned), data libraries (.js files inside a folder named data/, build 72: numbers and no logic), numbers inside strings, comments and regex literals, trivial math
//   (0, 1, -1, 2, 0.5), Math constants (Math.PI is a name, not a literal), 6-digit hex colours (0xRRGGBB), and pixel sizes in
//   CSS or style strings (they sit inside strings). Also skipped: setting-defaults.js (the one place numbers belong) and test.js.
// Method: a small tokenizer, not a parser. Imperfect on odd regex-versus-divide cases, but it counts the same way every run,
// and stability matters more than precision. Dependency-free; scans the whole tree in well under a second.
'use strict';
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const SCAN_DIRS = ['prototypes', 'ops'];
const SKIP_DIRS = new Set(['node_modules', 'third-party', 'docs', 'egm-notes', '.git']);
const SKIP_FILES = new Set(['setting-defaults.js', 'test.js']);
const TRIVIAL = new Set([0, 1, 2, 0.5]);
const REGEX_AFTER_WORDS = new Set(['return', 'typeof', 'case', 'do', 'else', 'in', 'of', 'instanceof', 'new', 'delete', 'void', 'throw', 'yield', 'await']);
const BASELINE = path.join(__dirname, 'new-numbers-baseline.json');
const NUM = /^(?:0[xX][0-9a-fA-F_]+|0[bB][01_]+|0[oO][0-7_]+|(?:\d[\d_]*\.?[\d_]*|\.\d[\d_]*)(?:[eE][+-]?\d+)?)n?/;

// Returns [{ line, text, value }] for every qualifying numeric literal in `src`.
function scanSource(src) {
  const out = [];
  const n = src.length;
  let i = 0, line = 1;
  let prevKind = '', prevWord = '';       // last significant token: 'id' | 'num' | 'close' | 'op' | 'str'
  let braceDepth = 0;
  const tpl = [];                         // brace depths at which a template literal's ${ ... } was opened
  const isIdStart = c => /[A-Za-z_$]/.test(c);
  const isIdChar = c => /[A-Za-z0-9_$]/.test(c);

  function readTemplateText() {           // positioned just after ` or just after the } closing a ${ }
    while (i < n) {
      const c = src[i];
      if (c === '\n') line++;
      if (c === '\\') { if (src[i + 1] === '\n') line++; i += 2; continue; }
      if (c === '`') { i++; prevKind = 'str'; return; }
      if (c === '$' && src[i + 1] === '{') { tpl.push(braceDepth); braceDepth++; i += 2; prevKind = 'op'; prevWord = ''; return; }
      i++;
    }
  }

  while (i < n) {
    const c = src[i];
    if (c === '\n') { line++; i++; continue; }
    if (c === ' ' || c === '\t' || c === '\r') { i++; continue; }
    // comments
    if (c === '/' && src[i + 1] === '/') { while (i < n && src[i] !== '\n') i++; continue; }
    if (c === '/' && src[i + 1] === '*') {
      i += 2;
      while (i < n && !(src[i] === '*' && src[i + 1] === '/')) { if (src[i] === '\n') line++; i++; }
      i += 2; continue;
    }
    // strings
    if (c === '"' || c === "'") {
      i++;
      while (i < n && src[i] !== c && src[i] !== '\n') { if (src[i] === '\\') i++; i++; }
      i++; prevKind = 'str'; continue;
    }
    if (c === '`') { i++; readTemplateText(); continue; }
    // identifiers and keywords (digits glued to a name are part of it, never a literal)
    if (isIdStart(c)) {
      const s = i; while (i < n && isIdChar(src[i])) i++;
      prevKind = 'id'; prevWord = src.slice(s, i); continue;
    }
    // numbers
    if (/\d/.test(c) || (c === '.' && /\d/.test(src[i + 1] || '') && prevKind !== 'id' && prevKind !== 'num' && prevKind !== 'close')) {
      const m = NUM.exec(src.slice(i, i + 40));
      const text = m ? m[0] : c;
      i += text.length;
      const clean = text.replace(/_/g, '').replace(/n$/, '');
      const value = Number(clean);
      const hexColour = /^0[xX][0-9a-fA-F]{6}$/.test(clean);
      if (!(value !== value) && !TRIVIAL.has(value) && !hexColour) out.push({ line, text, value });
      prevKind = 'num'; continue;
    }
    // regex literal or divide
    if (c === '/') {
      const regexOk = prevKind === '' || prevKind === 'op' || (prevKind === 'id' && REGEX_AFTER_WORDS.has(prevWord));
      if (regexOk) {
        let j = i + 1, inClass = false, ok = false;
        while (j < n && src[j] !== '\n') {
          const d = src[j];
          if (d === '\\') { j += 2; continue; }
          if (d === '[') inClass = true; else if (d === ']') inClass = false;
          else if (d === '/' && !inClass) { ok = true; break; }
          j++;
        }
        if (ok) { j++; while (j < n && isIdChar(src[j])) j++; i = j; prevKind = 'str'; continue; }
      }
      i++; prevKind = 'op'; continue;
    }
    // punctuation
    if (c === '{') { braceDepth++; i++; prevKind = 'op'; continue; }
    if (c === '}') {
      braceDepth--; i++;
      if (tpl.length && tpl[tpl.length - 1] === braceDepth) { tpl.pop(); readTemplateText(); continue; }
      prevKind = 'close'; continue;
    }
    if (c === ')' || c === ']') { i++; prevKind = 'close'; continue; }
    i++; prevKind = 'op'; prevWord = '';
  }
  return out;
}

function allFiles(root) {
  const files = [];
  for (const d of SCAN_DIRS) {
    const dir = path.join(root, d);
    if (!fs.existsSync(dir)) continue;
    (function walk(cur) {
      for (const e of fs.readdirSync(cur, { withFileTypes: true })) {
        const full = path.join(cur, e.name);
        if (e.isDirectory()) { if (!SKIP_DIRS.has(e.name)) walk(full); continue; }
        if (!e.isFile() || !e.name.endsWith('.js')) continue;
        if (e.name.endsWith('.min.js') || e.name.endsWith('.test.js') || SKIP_FILES.has(e.name)) continue;
        if (path.basename(cur) === 'data') continue; // build 72: a .js file in a data/ folder is a data library (a data pack: numbers and no logic), like a JSON pack
        files.push(path.relative(root, full).split(path.sep).join('/'));
      }
    })(dir);
  }
  return files.sort();
}

function countFiles(root, files) {
  const counts = {}, found = {};
  for (const rel of files) {
    const lits = scanSource(fs.readFileSync(path.join(root, rel), 'utf8'));
    if (lits.length) { counts[rel] = lits.length; found[rel] = lits; }
  }
  return { counts, found };
}

function changedFiles(root) { // read-only git; empty list if git is unavailable
  try {
    const { execFileSync } = require('node:child_process');
    const out = execFileSync('git', ['status', '--porcelain', '--', '.'], { cwd: root, encoding: 'utf8' });
    const top = execFileSync('git', ['rev-parse', '--show-prefix'], { cwd: root, encoding: 'utf8' }).trim();
    return out.split('\n').filter(Boolean).map(l => l.slice(3).replace(/^"|"$/g, '')).map(p => p.startsWith(top) ? p.slice(top.length) : p);
  } catch (_) { return []; }
}

function addedLineSet(root, rel) { // line numbers added since HEAD, or null (new file or no git)
  try {
    const { execFileSync } = require('node:child_process');
    const d = execFileSync('git', ['diff', '-U0', 'HEAD', '--', rel], { cwd: root, encoding: 'utf8', maxBuffer: 1 << 26 });
    if (!d) return null;
    const set = new Set();
    for (const m of d.matchAll(/^@@ -\d+(?:,\d+)? \+(\d+)(?:,(\d+))? @@/gm)) { const s = +m[1], k = m[2] === undefined ? 1 : +m[2]; for (let x = 0; x < k; x++) set.add(s + x); }
    return set;
  } catch (_) { return null; }
}

function loadBaseline(file) {
  const b = JSON.parse(fs.readFileSync(file || BASELINE, 'utf8'));
  return b.files || {};
}

// Compare counts to a baseline. Returns { ok, failures:[{file, baseline, now, lines:[{line,text}]}], shrunk:[{file,baseline,now}], total }.
function check(opts) {
  opts = opts || {};
  const root = opts.root || ROOT;
  const baseline = opts.baseline || loadBaseline(opts.baselineFile);
  const files = opts.files || allFiles(root);
  const { counts, found } = countFiles(root, files);
  const failures = [], shrunk = [];
  for (const file of Object.keys(counts).sort()) {
    const base = baseline[file] || 0;
    if (counts[file] > base) {
      const added = opts.noGit ? null : addedLineSet(root, file);
      let lines = found[file].map(l => ({ line: l.line, text: l.text }));
      if (added) { const only = lines.filter(l => added.has(l.line)); if (only.length) lines = only; }
      failures.push({ file, baseline: base, now: counts[file], lines });
    }
  }
  if (!opts.files) for (const file of Object.keys(baseline).sort()) { const now = counts[file] || 0; if (now < baseline[file]) shrunk.push({ file, baseline: baseline[file], now }); }
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  return { ok: failures.length === 0, failures, shrunk, total, counts };
}

function writeBaseline(root, file) {
  const { counts } = countFiles(root, allFiles(root));
  const sorted = {}; for (const k of Object.keys(counts).sort()) sorted[k] = counts[k];
  const total = Object.values(sorted).reduce((a, b) => a + b, 0);
  fs.writeFileSync(file || BASELINE, JSON.stringify({ about: 'Per-file count of qualifying numeric literals; see tools/check-new-numbers.js. Lower it with --write-baseline as numbers move into settings; never raise it to hide a failure.', total, files: sorted }, null, 1) + '\n');
  return { total, files: Object.keys(sorted).length };
}

function formatFailures(r) {
  const out = [];
  for (const f of r.failures) {
    out.push(f.file + ': ' + f.now + ' numeric literals, baseline ' + f.baseline + ' (' + (f.now - f.baseline) + ' new)');
    for (const l of f.lines.slice(0, 40)) out.push('    line ' + l.line + ': ' + l.text);
    if (f.lines.length > 40) out.push('    ... ' + (f.lines.length - 40) + ' more');
  }
  if (r.failures.length) out.push('Read each number through AmannSettings.get(name) with a default in prototypes/shared/setting-defaults.js (Rule 14).');
  return out.join('\n');
}

module.exports = { scanSource, allFiles, countFiles, check, writeBaseline, formatFailures, BASELINE, ROOT };

if (require.main === module) {
  const args = process.argv.slice(2);
  if (args.includes('--write-baseline')) {
    const r = writeBaseline(ROOT);
    console.log('Baseline written: ' + r.total + ' literals in ' + r.files + ' files -> tools/new-numbers-baseline.json');
  } else if (args[0] === '--list') {
    const lits = scanSource(fs.readFileSync(path.resolve(args[1]), 'utf8'));
    for (const l of lits) console.log(l.line + '\t' + l.text);
    console.log(lits.length + ' qualifying literals');
  } else {
    const known = new Set(allFiles(ROOT));
    const files = args.includes('--changed') ? changedFiles(ROOT).filter(f => known.has(f)) : undefined;
    const r = check({ files });
    if (!r.ok) { console.error(formatFailures(r)); process.exit(1); }
    console.log('new-numbers check passed: ' + r.total + ' literals' + (files ? ' in ' + files.length + ' changed files' : '') + (r.shrunk.length ? '; ' + r.shrunk.length + ' file(s) are below baseline, ratchet with --write-baseline' : ''));
  }
}
