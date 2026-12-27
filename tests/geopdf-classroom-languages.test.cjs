const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { rewriteHref } = require('../assets/campaign-links.js');

const root = path.join(__dirname, '..');
const site = 'https://www.mapnero.com/';
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const langs = [
  'en', 'de', 'fr', 'es', 'pt-BR', 'id', 'tr', 'ar', 'nb', 'sv', 'da', 'fi',
  'it', 'af', 'el', 'ms', 'pl', 'ru', 'uk', 'hi', 'ur', 'ja', 'ko', 'zh-Hans'
];
const classroomAnchors = new Set(['en', 'fr', 'es', 'pt-BR', 'id', 'tr']);
const slug = lang => lang.toLowerCase();
const guide = lang => lang === 'en' ? 'geopdf-maps.html' : `geopdf-maps-${slug(lang)}.html`;
const anchor = lang => classroomAnchors.has(lang) ? 'classroom-exercise' : 'practice-map';
const exercise = (lang, campaign) =>
  guide(lang) + (campaign ? '?mn_campaign=' + campaign : '') + '#' + anchor(lang);
const pack = lang => `downloads/mapnero-geopdf-practice-pack${lang === 'en' ? '' : '-' + slug(lang)}.zip`;
const pdf = (lang, platform) => `downloads/mapnero-${platform}-first-map-${slug(lang)}.pdf`;
const bundle = 'downloads/mapnero-geopdf-print-guides-24-languages.zip';
const hrefs = markup => [...markup.matchAll(/href="([^"]+)"/g)].map(m => m[1].replaceAll('&amp;', '&'));
const attr = (markup, name) => markup.match(new RegExp('(?:^|\\s)' + name + '="([^"]+)"'))?.[1];
const classroom = read('geopdf-classroom.html');
const rows = [...classroom.matchAll(/<tr>\s*<th scope="row"([^>]*)>([^<]+)<\/th>([\s\S]*?)<\/tr>/g)];
const expectedLabels = rows.map(row => row[2]);

test('classroom has precisely 24 unique locale rows and correctly paired downloads', () => {
  assert.deepEqual(rows.map(row => attr(row[1], 'lang')).sort(), [...langs].sort());
  for (const [, attrs, , cells] of rows) {
    const lang = attr(attrs, 'lang');
    assert.deepEqual(hrefs(cells), [
      pack(lang), exercise(lang, 'geopdf_classroom'), pdf(lang, 'iphone'), pdf(lang, 'android')
    ], lang);
    assert.match(cells, new RegExp('hreflang="' + lang + '"'));
    if (['ar', 'ur'].includes(lang)) assert.equal(attr(attrs, 'dir'), 'rtl', lang);
  }
  assert.ok(hrefs(classroom).includes(bundle));
  assert.match(classroom, /48 print sheets in 24 languages/);
});

test('README lists all 24 packs, exercises, and both printable sheets with GitHub attribution', () => {
  const source = read('README.md');
  const section = source.split('## GeoPDF classroom exercise\n')[1].split('\n## ')[0];
  assert.match(section, /Practice packs are available in 24 languages/);
  const lines = section.split('\n').filter(line => line.startsWith('| ') && line.includes('downloads/'));
  assert.equal(lines.length, 24);
  for (const lang of langs) {
    const line = lines.find(row => row.startsWith('| ' + expectedLabels[rows.findIndex(r => attr(r[1], 'lang') === lang)] + ' |'));
    assert.ok(line, lang);
    assert.deepEqual([...line.matchAll(/\]\(([^)]+)\)/g)].map(m => m[1]), [
      pack(lang), exercise(lang, 'github_readme'), pdf(lang, 'iphone'), pdf(lang, 'android')
    ].map(link => site + link), lang);
  }
  assert.ok(section.includes(site + bundle));
});

test('guide hub offers every language; exercise anchors exist and contain localized pack links', () => {
  const source = read('guides.html');
  assert.match(source, /GeoPDF classroom exercise in 24 languages/);
  const nav = source.match(/<nav aria-label="Classroom exercise languages">([\s\S]*?)<\/nav>/)[1];
  const links = [...nav.matchAll(/<a\s+([^>]+)>[^<]+<\/a>/g)];
  assert.deepEqual(links.map(m => attr(m[1], 'lang')).sort(), [...langs].sort());
  for (const [, attrs] of links) {
    const lang = attr(attrs, 'lang');
    assert.equal(attr(attrs, 'hreflang'), lang);
    assert.equal(attr(attrs, 'href'), exercise(lang));
    if (['ar', 'ur'].includes(lang)) assert.equal(attr(attrs, 'dir'), 'rtl', lang);
    const target = read(guide(lang));
    assert.match(target, new RegExp('\\bid="' + anchor(lang) + '"'));
    assert.ok(hrefs(target).includes(pack(lang)), lang + ' localized ZIP link');
  }
});

test('metadata and AI summaries agree on classroom language coverage and sheet count', () => {
  assert.match(classroom, /name="description" content="[^"]*in 24 languages/);
  const fr = read('geopdf-maps-fr.html');
  assert.match(fr, /Télécharger les dossiers d’exercice et les fiches à imprimer dans les 24 langues/);
  const short = read('llms.txt');
  const full = read('llms-full.txt');
  const section = full.split('Source: ' + site + 'geopdf-classroom.html\n')[1].split(/\n## [^\n]+\n\nSource: /)[0];
  for (const summary of [short, section]) {
    assert.match(summary, /GeoPDF classroom practice packs in 24 languages/);
    assert.match(summary, /48 printable iPhone and Android quick-start sheets/);
    assert.doesNotMatch(summary, /classroom exercise in (?:eight|8|12|20) languages|40 print sheets/);
  }
  assert.match(full, /GeoPDF classroom exercise in 24 languages/);
  assert.match(full, /Télécharger les dossiers d’exercice et les fiches à imprimer dans les 24 langues/);
  assert.doesNotMatch(section, /More printable quick starts|20 languages|3\.2 MB/);
  const labels = [...section.matchAll(/^\| (.+?) \| ZIP \| Exercise \| iPhone[^\n]*Android/gm)].map(m => m[1]);
  assert.deepEqual(labels.sort(), [...expectedLabels].sort());
  for (const lang of langs.slice(8)) {
    const target = read(guide(lang));
    const markup = [...target.matchAll(/<a\s+([^>]+)>([\s\S]*?)<\/a>/g)]
      .find(m => attr(m[1], 'href') === pack(lang));
    const label = markup[2].replace(/<[^>]+>/g, '');
    const text = full.split('Source: ' + site + guide(lang) + '\n')[1].split('\nSource: ')[0];
    assert.ok(text.includes(label), lang + ' ZIP download text absent from llms-full.txt');
  }
});

test('new hub links preserve an existing source campaign and classroom store attribution', () => {
  const hub = site + 'guides.html?mn_campaign=github_readme';
  for (const lang of langs) {
    const tagged = new URL(rewriteHref(exercise(lang), hub));
    assert.equal(tagged.searchParams.get('mn_campaign'), 'github_readme', lang);
    assert.equal(tagged.hash, '#' + anchor(lang), lang);
  }
  const storeLinks = hrefs(classroom);
  assert.equal(new URL(storeLinks.find(x => x.startsWith('https://apps.apple.com/'))).searchParams.get('ct'), 'geopdf_classroom');
  assert.equal(new URL(storeLinks.find(x => x.startsWith('https://play.google.com/'))).searchParams.get('utm_campaign'), 'geopdf_classroom');
  assert.ok(storeLinks.includes('start.html?mn_campaign=geopdf_classroom#download'));
});

test('download assets exist: 24 ZIP packs, 48 PDFs and the combined ZIP', () => {
  for (const file of [...langs.flatMap(lang => [pack(lang), pdf(lang, 'iphone'), pdf(lang, 'android')]), bundle]) {
    const asset = path.join(root, file);
    assert.ok(fs.statSync(asset).size > 0, file);
    const header = fs.readFileSync(asset).subarray(0, 4);
    assert.equal(header.toString('ascii'), file.endsWith('.zip') ? 'PK\x03\x04' : '%PDF', file);
  }
});
