import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { runInNewContext } from 'node:vm';
import { fixedHTML } from './history.mjs';
import { offlineHTML } from './offline.mjs';
import { isAllowedPreviewFile } from './preview.mjs';
import { validateDirectoryNames } from './directory-names.mjs';
import { loadProfile } from './test-profile.mjs';

const require = createRequire(import.meta.url);
const { messages, detectLanguage } = require('../locales.js');
const {
  LAW_META,
  isLawReviewDue,
  fmtNok,
  fmtSignedNok,
  parseIntStrict,
  parseNokStrict,
  normalizeStateRuntime,
  parseScenarioHash,
  parseScenarioHashStatus,
  encodeScenarioHash,
  evaluateRuntimeWithDrafts,
  computeNoBarnehage
} = require('../app.js');
const read = file => readFileSync(file, 'utf8').replaceAll('\r\n', '\n');

test('R219 test scope is versioned, linked and distinguishes draft from verified coverage', t => {
  const plan = loadProfile(process.cwd());
  assert.ok(!plan.reasons.includes('missing'), 'Restore tools/test-profile.json');
  assert.match(read('docs/HANDOFF.md'), /\]\(\.\.\/tools\/test-profile\.json\)/);
  if (plan.status !== 'planned') t.diagnostic('R219 scope pending. Structural verification only.');
});

test('manual update instructions require a visible update control', () => {
  const page = read('index.html');
  assert.match(page, /<html\b[^>]*\blang="nb"[^>]*\bdata-region="NO"/);
  assert.match(page, /id="update"[^>]*hidden[^>]*>[^<]*<\/button>\s*<p data-text="browserUpdates"/);
  assert.match(read('style.css'), /#update\[hidden\]\s*\{\s*display:\s*none/);
  assert.match(page, /id="offline"[\s\S]*?<\/a>\s*<p data-text="downloadHelp"/);
  assert.doesNotMatch(read('offline.html'), /data-text="(?:updates|browserUpdates|downloadHelp)"/);
});

test('(A) class Norway NO region UI: bilingual nb + en Beta dictionary, complete labels, safe fallback', () => {
  assert.deepEqual(Object.keys(messages), ['nb', 'en']);
  for (const [lang, t] of Object.entries(messages)) {
    assert.equal(detectLanguage([lang]), lang);
    for (const field of Object.keys(messages.nb)) assert.ok(t[field]?.trim(), lang + ' ' + field);
    for (const [, field] of read('index.html').matchAll(/data-text="([^"]+)"/g)) assert.ok(t[field], field);
  }
  assert.equal(detectLanguage(['nb-NO']), 'nb');
  assert.equal(detectLanguage(['no']), 'nb');
  assert.equal(detectLanguage(['nn-NO']), 'nb');
  assert.equal(detectLanguage(['en-GB']), 'en');
  assert.equal(detectLanguage(['en-US']), 'en');
  assert.equal(detectLanguage([], 'fr-FR'), 'nb');
});

test('all 28 independent-hand-calculation Oracles in tools/oracles/index.json match computeNoBarnehage exactly', () => {
  const oracleDoc = JSON.parse(read('tools/oracles/index.json'));
  assert.equal(oracleDoc.cases.length, 28);
  for (const c of oracleDoc.cases) {
    assert.equal(c.origin, 'independent-hand-calculation', c.id);
    const res = computeNoBarnehage(c.input, { evaluationDate: c.evaluationDate });
    assert.equal(res.ok, true, `${c.id} should evaluate ok (got ${res.reason})`);
    assert.equal(res.ruleSetId, c.ruleVersion, `${c.id}.ruleSetId`);
    assert.equal(res.evaluationDate, c.evaluationDate, `${c.id}.evaluationDate`);
    assert.equal(res.period, c.evaluationDate < '2026-08-01' ? '2026-p1' : '2026-p2', `${c.id}.period`);
    assert.ok(res.snapshot && typeof res.snapshot.revision === 'number', `${c.id}.snapshot.revision`);
    for (const [k, exp] of Object.entries(c.expected)) {
      const actual = res[k];
      if (typeof exp === 'boolean') {
        assert.equal(actual, exp, `${c.id}.${k}`);
      } else {
        assert.equal(String(actual), String(exp), `${c.id}.${k}`);
      }
    }
  }
});

test('strict API validation & calculator-kit v1.1.0 guardrails', () => {
  // Invalid values rejected
  for (const badVal of [-1, 100000001, 12.5, '650 000', '650,50', 'abc', null, true, NaN]) {
    const r = computeNoBarnehage({ householdIncomeNok: badVal });
    assert.equal(r.ok, false, `should reject householdIncomeNok=${JSON.stringify(badVal)}`);
    assert.equal(r.actionsAllowed, false);
    assert.equal(r.errorField, 'householdIncomeNok');
  }

  // Unknown keys strictly rejected across all paths
  for (const badObj of [{ foo: 1 }, { taxYear: '2026' }]) {
    assert.equal(computeNoBarnehage(badObj).ok, false);
    assert.equal(evaluateRuntimeWithDrafts(badObj, {}).ok, false);
    assert.equal(evaluateRuntimeWithDrafts({}, badObj).ok, false);
    assert.throws(() => normalizeStateRuntime(badObj), TypeError);
    assert.throws(() => encodeScenarioHash(badObj), TypeError);
  }
  assert.equal(computeNoBarnehage({}, { bogusOpt: true }).ok, false);
  assert.equal(evaluateRuntimeWithDrafts({}, {}, { bogusOpt: true }).ok, false);

  // Explicit undefined strictly rejected
  assert.equal(computeNoBarnehage({ evaluationDate: undefined }).ok, false);
  assert.equal(computeNoBarnehage({}, { evaluationDate: undefined }).ok, false);
  assert.equal(computeNoBarnehage({ householdIncomeNok: undefined }).ok, false);
  assert.throws(() => normalizeStateRuntime({ householdIncomeNok: undefined }), TypeError);

  // Non-enumerable & Symbol keys rejected
  const nonEnum = {};
  Object.defineProperty(nonEnum, 'municipalityZone', { value: 'zone_1_4', enumerable: false });
  assert.equal(computeNoBarnehage(nonEnum).ok, false);
  assert.throws(() => normalizeStateRuntime(nonEnum), TypeError);
  const symObj = { [Symbol('x')]: 1 };
  assert.equal(computeNoBarnehage(symObj).ok, false);

  // Conflicting evaluationDate rejected
  assert.equal(
    computeNoBarnehage({ evaluationDate: '2026-06-15' }, { evaluationDate: '2026-09-01' }).ok,
    false
  );

  // Period derivation from evaluationDate & explicit period/date mismatch rejection
  const p1Derived = computeNoBarnehage({ evaluationDate: '2026-06-15' });
  assert.equal(p1Derived.ok, true);
  assert.equal(p1Derived.period, '2026-p1');
  assert.equal(p1Derived.ruleSetId, 'no-barnehage-2026-p1');
  const p2Derived = computeNoBarnehage({ evaluationDate: '2026-09-01' });
  assert.equal(p2Derived.ok, true);
  assert.equal(p2Derived.period, '2026-p2');
  assert.equal(p2Derived.ruleSetId, 'no-barnehage-2026-p2');
  const mismatch1 = computeNoBarnehage({ period: '2026-p1', evaluationDate: '2026-09-01' });
  assert.equal(mismatch1.ok, false);
  assert.equal(mismatch1.reason, 'period-date-mismatch');
  const mismatch2 = computeNoBarnehage({ period: '2026-p2' }, { evaluationDate: '2026-06-15' });
  assert.equal(mismatch2.ok, false);
  assert.equal(mismatch2.reason, 'period-date-mismatch');

  // Strict hash parser rejects malformed hashes & round-trips valid hashes
  assert.equal(parseScenarioHashStatus('').status, 'empty');
  assert.equal(parseScenarioHashStatus('#').status, 'empty');
  for (const badHash of ['#?z=zone_1_4', '#z=zone_1_4&&inc=500000', '#z=zone_1_4&z=zone_5_6', '#unknown=1', '#inc=abc', '#z=mars']) {
    assert.equal(parseScenarioHashStatus(badHash).status, 'invalid', badHash);
    assert.equal(parseScenarioHash(badHash), null, badHash);
  }
  const encoded = encodeScenarioHash({
    period: '2026-p1',
    municipalityZone: 'zone_5_6',
    householdIncomeNok: 500000,
    childCount: 2,
    child1BirthYear: 2022,
    child2BirthYear: 2024,
    hoursPerWeek: 30,
    mealFeeMonthlyNok: 300
  });
  const decoded = parseScenarioHashStatus(encoded);
  assert.equal(decoded.status, 'valid');
  assert.equal(decoded.state.municipalityZone, 'zone_5_6');
  assert.equal(decoded.state.hoursPerWeek, 30);

  // Exact BigInt NOK formatting (nb & en)
  assert.equal(fmtNok(1200, 'nb'), '1\u00a0200\u00a0kr');
  assert.equal(fmtNok(1200, 'en'), '1,200\u00a0kr');
  assert.equal(fmtSignedNok(-585, 'nb'), '−585\u00a0kr');
  assert.equal(fmtNok(1200.5, 'en'), '1,201\u00a0kr');
  assert.equal(parseIntStrict('41', { min: 1, max: 50 }), 41);
  assert.equal(parseNokStrict('692465', { minNok: 0, maxNok: 100000000 }), 692465);
});

test('LAW_META window boundaries and reviewDue in Europe/Oslo', () => {
  assert.equal(LAW_META.region, 'NO');
  assert.equal(LAW_META.effectiveFrom, '2026-01-01');
  assert.equal(LAW_META.effectiveTo, '2026-12-31');
  assert.equal(LAW_META.reviewDue, '2027-08-01');
  assert.equal(LAW_META.timeZone, 'Europe/Oslo');
  assert.equal(LAW_META.officialUrl, 'https://www.udir.no/regelverk-og-tilsyn/barnehage/foreldrebetaling/');

  assert.equal(computeNoBarnehage({ evaluationDate: '2025-12-31' }).ok, false);
  assert.equal(computeNoBarnehage({ evaluationDate: '2026-01-01' }).ruleSetId, 'no-barnehage-2026-p1');
  assert.equal(computeNoBarnehage({ evaluationDate: '2026-07-31' }).ruleSetId, 'no-barnehage-2026-p1');
  assert.equal(computeNoBarnehage({ evaluationDate: '2026-08-01' }).ruleSetId, 'no-barnehage-2026-p2');
  assert.equal(computeNoBarnehage({ evaluationDate: '2026-12-31' }).ruleSetId, 'no-barnehage-2026-p2');
  assert.equal(computeNoBarnehage({ evaluationDate: '2027-01-01' }).ok, false);

  const dueDayOslo = new Date('2027-08-01T00:00:00+02:00');
  assert.equal(isLawReviewDue(new Date(+dueDayOslo - 1)), false);
  assert.equal(isLawReviewDue(dueDayOslo), true);
});

test('static HTML sync: traceRuleVal has no hardcoded date and default hero matches engine', () => {
  const html = read('index.html');
  assert.match(html, /<code id="traceRuleVal">no-barnehage-2026-p2<\/code>/);
  const defRes = computeNoBarnehage();
  assert.equal(defRes.ok, true);
  assert.equal(defRes.totalMonthlyNok, 965);
  assert.match(html, /<output id="heroTotalOut" dir="ltr">965 kr\/mnd<\/output>/);
});

test('one portable file with same version and full license', () => {
  const html = read('offline.html');
  assert.equal(html, offlineHTML(), 'Rebuild with node tools/offline.mjs');
  assert.ok(html.includes(read('LICENSE').trimEnd()));
  const release = read('version.js').trim().match(/^const RELEASE = '(v(?:\d{3}|[1-9]\d{3,}))';$/)?.[1];
  assert.ok(release, 'Unrecognized version.js');
  assert.ok(html.includes(read('version.js').trim()));
  const homeUrlRe = /^https:\/\/peterkuo\.github\.io\/webApps\/?$/;
  const feedbackUrlRe = /^https:\/\/peterkuo\.github\.io\/webApps\/feedback\/\?/;
  const staticHtml = html
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, m => m.slice(0, m.indexOf('>') + 1))
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '');
  const badRefs = [];
  for (const m of staticHtml.matchAll(/<([a-zA-Z][\w:-]*)\b([^>]*)>/g)) {
    const tag = m[1].toLowerCase();
    for (const am of m[2].matchAll(/\b(href|src)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/gi)) {
      const val = (am[2] ?? am[3] ?? am[4] ?? '').trim();
      if (!val || val.startsWith('#') || val.startsWith('data:') || val.startsWith('blob:')) continue;
      if (tag === 'a' && am[1].toLowerCase() === 'href' && (homeUrlRe.test(val) || feedbackUrlRe.test(val))) continue;
      badRefs.push(`${tag}[${am[1]}=${val}]`);
    }
  }
  assert.deepEqual(badRefs, [], 'Unexpected external/local href or src in offline.html');
  assert.doesNotMatch(staticHtml, /google-site-verification/i);
  assert.doesNotMatch(html, /goatcounter/i);
  assert.match(html, /id="moreApps" href="https:\/\/peterkuo\.github\.io\/webApps\/" target="_blank" rel="noopener noreferrer"/);
  assert.match(html, /id="feedback" href="https:\/\/peterkuo\.github\.io\/webApps\/feedback\/\?app=no-barnehage&amp;lang=nb"/);
  const indexHtml = read('index.html');
  assert.match(indexHtml, /<dialog\b[^>]*aria-labelledby="guide"[\s\S]*?id="moreApps"[\s\S]*?<\/dialog>/);
  assert.doesNotMatch(indexHtml.replace(/<dialog\b[\s\S]*?<\/dialog>/, ''), /id="moreApps"|https:\/\/peterkuo\.github\.io\/webApps\//);
  assert.doesNotMatch(read('style.css'), /@import\b|url\(/i);
  assert.match(indexHtml, /href="\.\/offline.html" download=/);
});

test('keyboard shortcuts trigger the download link', () => {
  let keydown, calls = 0;
  runInNewContext(read('download.js'), {
    document: {
      addEventListener(type, fn) { if (type === 'keydown') keydown = fn; },
      getElementById(id) { assert.equal(id, 'offline'); return { click() { calls++; } }; }
    }
  });
  for (const [ctrlKey, metaKey] of [[false, true], [true, false], [false, false]]) {
    keydown({ ctrlKey, metaKey, key: 's', cancelable: true, preventDefault() {} });
  }
  assert.equal(calls, 2);
});

test('cache and home screen assets are local', () => {
  const files = new Set();
  const self = { registration: { scope: 'https://example.org/project/' }, addEventListener() {} };
  runInNewContext(read('sw.js') + '\nfor (const f of files) seen.add(f);',
    { self, seen: files, importScripts() {}, RELEASE: 'test' });
  for (const f of files) assert.ok(f.startsWith('./') && existsSync(f), f);
  for (const [, url] of read('index.html').matchAll(/(?:href|src)="(\.\/[^"]+)"/g)) assert.ok(files.has(url), url);
  const manifest = JSON.parse(read('manifest.webmanifest'));
  assert.equal(manifest.scope, './');
  assert.equal(manifest.start_url, './');
  for (const icon of manifest.icons) assert.ok(files.has(icon.src), icon.src);
});

test('Help distinguishes browser and installed updates from fixed offline files', () => {
  const page = read('index.html');
  const file = read('offline.html');
  assert.match(page, /id="update".*data-text="checkUpdate"/);
  assert.match(page, /id="update"[\s\S]*?data-text="browserUpdates"[\s\S]*?id="offline"[\s\S]*?data-text="downloadHelp"/);
  assert.match(file, /data-text="fixedVersion"/);
  assert.doesNotMatch(file, /data-text="updates"|serviceWorker|location\.reload|id="offline"|id="update"|\bfetch\(/);
  for (const t of Object.values(messages)) {
    for (const key of ['checking', 'latest', 'updated', 'updateFailed', 'checkUpdate']) assert.ok(t[key]?.trim());
    assert.ok(t.updates.includes(t.checkUpdate) && t.downloadHelp.includes('HTML'));
    assert.ok(t.updates && t.browserUpdates && t.updates !== t.browserUpdates && t.fixedVersion.includes('HTML'));
  }
  assert.equal(messages.en.checkUpdate, 'Check for updates and install');
  assert.match(page, /<dialog\b(?:(?!<\/dialog>)[\s\S])*id="update"/);
  assert.match(messages.en.fixedVersion, /never updates itself/);
});

test('reserve extra space below the top inset', () => {
  assert.match(read('index.html'), /viewport-fit=cover/);
  const css = read('style.css');
  assert.match(css, /calc\(env\(safe-area-inset-top,\s*0px\) \+ var\(--top-gap\)\)/);
  assert.match(css, /--top-gap:\s*[1-9]\d*px/);
});

test('localized public directory names (all 18 languages)', () => {
  const names = JSON.parse(read('tools/directory-names.json'));
  validateDirectoryNames(names, 'no-barnehage');
});

test('preview server allows every local asset referenced by index.html and sw.js', () => {
  const files = new Set();
  const self = { registration: { scope: 'https://example.org/project/' }, addEventListener() {} };
  runInNewContext(read('sw.js') + '\nfor (const f of files) seen.add(f);',
    { self, seen: files, importScripts() {}, RELEASE: 'test' });
  for (const [, url] of read('index.html').matchAll(/(?:href|src)="(\.\/[^"]+)"/g)) files.add(url);
  for (const tag of read('index.html').replace(/<!--[\s\S]*?-->/g, '').matchAll(/<script\b[^>]*>/gi)) {
    const src = /\ssrc\s*=\s*(?:"([^"]+)"|'([^']*)'|([^\s>]+))/i.exec(tag[0]);
    if (!src) continue;
    const url = src[1] || src[2] || src[3];
    if (/^(?:https?:|data:|\/\/)/i.test(url)) continue;
    const rel = decodeURIComponent(url.split(/[?#]/)[0]).replace(/^\.\//, '');
    assert.ok(isAllowedPreviewFile(rel) && existsSync(rel), 'Missing or blocked local script: ' + rel);
  }
  for (const f of files) {
    if (f === './') continue;
    const rel = f.split(/[?#]/)[0].replace(/^\.\//, '');
    assert.ok(isAllowedPreviewFile(rel), 'preview.mjs must allow ' + rel);
  }
});

test('interactive controls with ids in index.html are wired in scripts', () => {
  const html = read('index.html');
  const scripts = readdirSync('.').filter(f => f.endsWith('.js') && f !== 'sw.js').map(read).join('\n');
  const dialogFormCloseIds = new Set(
    [...html.matchAll(/<form[^>]*method="dialog"[^>]*>[\s\S]*?<\/form>/gi)]
      .flatMap(m => [...m[0].matchAll(/<button\b[^>]*\bid="([^"]+)"/gi)].map(b => b[1]))
  );
  for (const [, tag, id] of html.matchAll(/<(button|select|input)\b[^>]*\bid="([^"]+)"/gi)) {
    if (dialogFormCloseIds.has(id)) continue;
    const escaped = id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const wired = new RegExp(`(['"\`#])${escaped}\\b`).test(scripts);
    assert.ok(wired, `Orphan <${tag} id="${id}"> in index.html is never referenced by any script`);
  }
});

test('archive builder refuses networked, unlicensed or unsupported storage copies', () => {
  const html = read('offline.html'), license = read('LICENSE');
  const version = html.match(/const RELEASE = '(v\d+)';/)[1];
  assert.match(fixedHTML(html, version, license), /Content-Security-Policy/);
  assert.throws(() => fixedHTML(html.replace('</body>', '<script>fetch(url)</script></body>'), version, license));
  assert.throws(() => fixedHTML(html, version, ''));
  assert.throws(() => fixedHTML(html.replace('</body>', '<script>localStorage.clear()</script></body>'), version, license));
});

test('app.js + CalculatorKit workbench lifecycle: numeric commit, invalid-draft retraction & recovery, Share/Copy/CSV/Print/ClearSaved', async () => {
  const html = read('index.html');
  const nodes = new Map();
  const makeNode = (tag, id = '') => {
    const attrs = new Map();
    const listeners = new Map();
    const classes = new Set();
    const node = {
      tagName: tag.toUpperCase(),
      id,
      value: '',
      textContent: '',
      hidden: false,
      disabled: false,
      open: false,
      style: {},
      dataset: {},
      children: [],
      classList: {
        add: c => classes.add(c),
        remove: c => classes.delete(c),
        toggle: (c, f) => (f === undefined ? (classes.has(c) ? classes.delete(c) : classes.add(c)) : (f ? classes.add(c) : classes.delete(c))),
        contains: c => classes.has(c)
      },
      setAttribute: (k, v) => { attrs.set(k, String(v)); if (k === 'id') nodes.set(String(v), node); },
      getAttribute: k => (attrs.has(k) ? attrs.get(k) : null),
      removeAttribute: k => attrs.delete(k),
      hasAttribute: k => attrs.has(k),
      addEventListener: (ev, fn) => { if (!listeners.has(ev)) listeners.set(ev, []); listeners.get(ev).push(fn); },
      removeEventListener: (ev, fn) => { const arr = listeners.get(ev); if (arr) listeners.set(ev, arr.filter(x => x !== fn)); },
      dispatchEvent: ev => {
        const type = typeof ev === 'string' ? ev : ev.type;
        const evt = typeof ev === 'string' ? { type, target: node, currentTarget: node, preventDefault() {} } : ev;
        if (typeof node['on' + type] === 'function') node['on' + type](evt);
        for (const fn of listeners.get(type) || []) fn(evt);
        return true;
      },
      click() { return node.dispatchEvent('click'); },
      focus() {},
      blur() {},
      select() {},
      showModal() { node.open = true; },
      close() { node.open = false; },
      showPopover() {},
      hidePopover() {},
      append(...items) { for (const it of items) { node.children.push(it); if (it.id) nodes.set(it.id, it); } },
      appendChild(it) { node.children.push(it); if (it?.id) nodes.set(it.id, it); return it; },
      add(opt) { node.options.push(opt); node.children.push(opt); },
      options: [],
      replaceChildren(...items) { node.children = [...items]; node.options = []; },
      remove() { if (node.id) nodes.delete(node.id); },
      closest() { return { append: (...items) => { for (const it of items) if (it.id) nodes.set(it.id, it); } }; },
      querySelectorAll: () => [],
      querySelector: () => null
    };
    if (id) nodes.set(id, node);
    return node;
  };

  for (const m of html.matchAll(/<([a-zA-Z][\w-]*)\b([^>]*)>/g)) {
    const tag = m[1].toLowerCase();
    const idMatch = /\bid="([^"]+)"/.exec(m[2]);
    if (!idMatch) continue;
    const node = makeNode(tag, idMatch[1]);
    const valMatch = /\bvalue="([^"]*)"/.exec(m[2]);
    if (valMatch) node.value = valMatch[1];
  }

  const store = new Map([
    ['no-barnehage.state.v2.lock', '{"holder":"other"}'],
    ['no-barnehage.language', 'nb']
  ]);
  const localStorage = {
    getItem: k => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => { store.set(k, String(v)); },
    removeItem: k => { store.delete(k); }
  };

  const shareCalls = [];
  let shareShouldAbort = false;
  const clipboardCalls = [];
  let printCalls = 0;
  const downloadCalls = [];

  const document = {
    title: 'Barnehage Makspris & Moderasjon (2026)',
    documentElement: { lang: 'nb', dir: 'ltr', setAttribute() {} },
    body: makeNode('body'),
    activeElement: null,
    getElementById: id => nodes.get(id) || null,
    querySelector: sel => {
      if (sel === 'input[aria-invalid]') {
        for (const n of nodes.values()) if (n.tagName === 'INPUT' && n.getAttribute('aria-invalid')) return n;
        return null;
      }
      if (sel === 'dialog') return makeNode('dialog');
      return null;
    },
    querySelectorAll: () => [],
    createElement: tag => {
      const n = makeNode(tag);
      if (tag === 'a') {
        n.click = () => { downloadCalls.push({ download: n.download || n.getAttribute('download'), href: n.href || n.getAttribute('href') }); };
      }
      return n;
    },
    addEventListener() {},
    execCommand: () => false
  };

  const windowObj = {
    location: { protocol: 'https:', origin: 'https://example.org', pathname: '/no-barnehage/', search: '', hash: '' },
    history: { state: null, replaceState() {} },
    navigator: {
      languages: ['nb-NO'],
      language: 'nb-NO',
      share: async data => {
        if (shareShouldAbort) {
          const e = new Error('User cancelled');
          e.name = 'AbortError';
          throw e;
        }
        shareCalls.push(data);
      },
      clipboard: {
        writeText: async txt => { clipboardCalls.push(txt); }
      }
    },
    localStorage,
    document,
    URL: { createObjectURL: () => 'blob:mock-csv', revokeObjectURL() {} },
    URLSearchParams,
    Option: function Option(text = '', value = '') { this.text = text; this.value = value; this.textContent = text; },
    Blob,
    print: () => { printCalls += 1; },
    addEventListener() {},
    matchMedia: () => ({ matches: false, addEventListener() {} }),
    setTimeout,
    clearTimeout,
    console
  };
  windowObj.window = windowObj;
  windowObj.globalThis = windowObj;
  windowObj.self = windowObj;
  windowObj.location = windowObj.location;

  const ctx = {
    ...windowObj,
    RELEASE: 'v001',
    location: windowObj.location,
    history: windowObj.history,
    navigator: windowObj.navigator
  };
  ctx.window = ctx;
  ctx.globalThis = ctx;
  ctx.self = ctx;

  runInNewContext(
    read('locales.js') + '\n' + read('calc-kit.js') + '\n' + read('calc-descriptor.js') + '\n' + read('calc.js') + '\n' + read('app.js'),
    ctx
  );

  // 1. Valid numeric input commits & updates hero
  const incEl = nodes.get('incomeInput');
  incEl.value = '850000';
  incEl.dispatchEvent('input');
  assert.equal(nodes.get('heroTotalOut').textContent, '1\u00a0550\u00a0kr/mnd');
  assert.equal(nodes.get('traceRuleVal').textContent, 'no-barnehage-2026-p2');

  // 2. Invalid draft retracts ALL outputs (including traceRuleVal), then valid edit recovers
  incEl.value = 'abc';
  incEl.dispatchEvent('input');
  assert.equal(nodes.get('heroTotalOut').textContent, '—');
  assert.equal(nodes.get('traceRuleVal').textContent, '—');
  incEl.value = '650000';
  incEl.dispatchEvent('input');
  assert.equal(nodes.get('heroTotalOut').textContent, '965\u00a0kr/mnd');
  assert.equal(nodes.get('traceRuleVal').textContent, 'no-barnehage-2026-p2');

  // 3. Default Share (opt-in OFF) shares ONLY clean URL + title (ZERO private income)
  await nodes.get('shareBtn').onclick();
  assert.equal(shareCalls.length, 1);
  assert.equal(shareCalls[0].url, 'https://example.org/no-barnehage/');
  assert.doesNotMatch(shareCalls[0].text, /650/);

  // 4. Opt-in Share (ON) includes scenario # hash; AbortError skips clipboard fallback
  nodes.get('shareIncludeScenarioBtn').onclick();
  await nodes.get('shareBtn').onclick();
  assert.equal(shareCalls.length, 2);
  assert.match(shareCalls[1].url, /^https:\/\/example\.org\/no-barnehage\/#p=2026-p2&z=zone_1_4&inc=650000/);

  const clipBeforeAbort = clipboardCalls.length;
  shareShouldAbort = true;
  await nodes.get('shareBtn').onclick();
  assert.equal(clipboardCalls.length, clipBeforeAbort, 'AbortError must not fall back to clipboard');
  shareShouldAbort = false;

  // 5. Copy, CSV, Print, and ClearSaved all execute
  await nodes.get('copySummary').onclick();
  assert.ok(clipboardCalls.length > clipBeforeAbort, 'Copy button must invoke clipboard');
  assert.match(clipboardCalls[clipboardCalls.length - 1], /965/);

  nodes.get('exportCsvBtn').onclick();
  assert.equal(downloadCalls.length, 1, 'CSV button must trigger download');
  assert.equal(downloadCalls[0].download, 'no-barnehage-2026-p2.csv');

  nodes.get('printBtn').onclick();
  assert.equal(printCalls, 1, 'Print button must invoke window.print()');

  // 6. P1-01 Async ClearSaved race test (a): edit 543210 -> immediate clearSavedBtn -> await microtasks -> storage stays empty
  const flushAsync = async () => { for (let i = 0; i < 8; i++) await Promise.resolve(); };
  store.delete('no-barnehage.state.v2.lock'); // clear foreign lock so normal saves can execute
  incEl.value = '543210';
  incEl.dispatchEvent('input');
  const clearPromiseA = nodes.get('clearSavedBtn').onclick();
  await clearPromiseA;
  await flushAsync();
  assert.equal(store.has('no-barnehage.state.v1'), false, 'Race (a): state.v1 must not resurrect');
  assert.equal(store.has('no-barnehage.state.v2'), false, 'Race (a): state.v2 must not resurrect');
  assert.equal(store.has('no-barnehage.state.v2.mirror'), false, 'Race (a): state.v2.mirror must not resurrect');
  assert.equal(store.has('no-barnehage.language'), false, 'Race (a): language must be cleared');

  // 7. P1-01 Post-clear save recovery test (b): normal save -> clearSavedBtn -> edit 765432 -> persists cleanly
  incEl.value = '543210';
  incEl.dispatchEvent('input');
  await flushAsync();
  assert.equal(store.has('no-barnehage.state.v2'), true, 'Pre-clear edit 543210 must persist');
  assert.match(store.get('no-barnehage.state.v2'), /"543210"/);

  await nodes.get('clearSavedBtn').onclick();
  await flushAsync();
  assert.equal(store.has('no-barnehage.state.v2'), false, 'Post-clear storage must be empty');

  incEl.value = '765432';
  incEl.dispatchEvent('input');
  await flushAsync();
  assert.equal(store.has('no-barnehage.state.v2'), true, 'Post-clear edit 765432 must persist cleanly');
  assert.match(store.get('no-barnehage.state.v2'), /"765432"/);

  // 8. Serialized navigator.locks.request mock: post-clear edit 765432 persists AND foreign .state.v2.lock stays 100% intact
  let lockChain = Promise.resolve();
  windowObj.navigator.locks = {
    request(_name, _opts, cb) {
      const fn = typeof _opts === 'function' ? _opts : cb;
      const p = lockChain.then(() => fn());
      lockChain = p.catch(() => {});
      return p;
    }
  };
  await nodes.get('clearSavedBtn').onclick();
  await flushAsync();
  assert.equal(store.has('no-barnehage.state.v2'), false, 'With navigator.locks: post-clear storage must be empty');

  incEl.value = '765432';
  incEl.dispatchEvent('input');
  await flushAsync();
  await lockChain;
  assert.equal(store.has('no-barnehage.state.v2'), true, 'With navigator.locks: post-clear edit 765432 must persist');
  assert.match(store.get('no-barnehage.state.v2'), /"765432"/);

  store.set('no-barnehage.state.v2.lock', '{"holder":"other"}');
  await nodes.get('clearSavedBtn').onclick();
  await flushAsync();
  await lockChain;
  assert.equal(store.has('no-barnehage.state.v2'), false, 'With foreign lock + navigator.locks: state.v2 must be cleared');
  assert.equal(store.get('no-barnehage.state.v2.lock'), '{"holder":"other"}', 'With navigator.locks: ClearSaved must NOT overwrite or delete foreign state.v2.lock');
});
