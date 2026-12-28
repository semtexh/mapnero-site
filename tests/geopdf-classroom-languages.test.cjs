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
  'it', 'af', 'el', 'ms', 'pl', 'ru', 'uk', 'hi', 'ur', 'ja', 'ko', 'zh-Hans', 'zh-Hant'
];
const classroomAnchors = new Set(['en', 'fr', 'es', 'pt-BR', 'id', 'tr']);
const slug = lang => lang.toLowerCase();
const guide = lang => lang === 'zh-Hant' ? 'geopdf-classroom-zh-hant.html' : lang === 'en' ? 'geopdf-maps.html' : `geopdf-maps-${slug(lang)}.html`;
const anchor = lang => classroomAnchors.has(lang) ? 'classroom-exercise' : 'practice-map';
const exercise = (lang, campaign) =>
  guide(lang) + (campaign ? '?mn_campaign=' + campaign : '') + '#' + anchor(lang);
const pack = lang => `downloads/mapnero-geopdf-practice-pack${lang === 'en' ? '' : '-' + slug(lang)}.zip`;
const pdf = (lang, platform) => `downloads/mapnero-${platform}-first-map-${slug(lang)}.pdf`;
const bundle = 'downloads/mapnero-geopdf-print-guides-25-languages.zip';
const legacyBundle = 'downloads/mapnero-geopdf-print-guides-24-languages.zip';
const originalBundle = 'downloads/mapnero-geopdf-print-guides-20-languages.zip';
const hrefs = markup => [...markup.matchAll(/href="([^"]+)"/g)].map(m => m[1].replaceAll('&amp;', '&'));
const attr = (markup, name) => markup.match(new RegExp('(?:^|\\s)' + name + '="([^"]+)"'))?.[1];
const classroom = read('geopdf-classroom.html');
const rows = [...classroom.matchAll(/<tr>\s*<th scope="row"([^>]*)>([^<]+)<\/th>([\s\S]*?)<\/tr>/g)];
const expectedLabels = rows.map(row => row[2]);

test('classroom has precisely 25 unique locale rows and correctly paired downloads', () => {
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
  assert.ok(hrefs(classroom).includes(legacyBundle));
  assert.match(classroom, /50 print sheets in 25 languages/);
});

test('README lists all 25 packs, exercises, and both printable sheets with GitHub attribution', () => {
  const source = read('README.md');
  const section = source.split('## GeoPDF classroom exercise\n')[1].split('\n## ')[0];
  assert.match(section, /Practice packs are available in 25 languages/);
  const lines = section.split('\n').filter(line => line.startsWith('| ') && line.includes('downloads/'));
  assert.equal(lines.length, 25);
  for (const lang of langs) {
    const line = lines.find(row => row.startsWith('| ' + expectedLabels[rows.findIndex(r => attr(r[1], 'lang') === lang)] + ' |'));
    assert.ok(line, lang);
    assert.deepEqual([...line.matchAll(/\]\(([^)]+)\)/g)].map(m => m[1]), [
      pack(lang), exercise(lang, 'github_readme'), pdf(lang, 'iphone'), pdf(lang, 'android')
    ].map(link => site + link), lang);
  }
  assert.ok(section.includes(site + bundle));
  assert.ok(section.includes(site + legacyBundle));
});

test('guide hub offers every language; exercise anchors exist and contain localized pack links', () => {
  const source = read('guides.html');
  assert.match(source, /GeoPDF classroom exercise in 25 languages/);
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
  assert.match(classroom, /name="description" content="[^"]*in 25 languages/);
  const fr = read('geopdf-maps-fr.html');
  assert.match(fr, /Télécharger les dossiers d’exercice et les fiches à imprimer dans les 25 langues/);
  const short = read('llms.txt');
  const full = read('llms-full.txt');
  const section = full.split('Source: ' + site + 'geopdf-classroom.html\n')[1].split(/\n## [^\n]+\n\nSource: /)[0];
  for (const summary of [short, section]) {
    assert.match(summary, /GeoPDF classroom practice packs in 25 languages/);
    assert.match(summary, /50 printable iPhone and Android quick-start sheets/);
    assert.doesNotMatch(summary, /classroom exercise in (?:eight|8|12|20) languages|40 print sheets/);
  }
  assert.match(full, /GeoPDF classroom exercise in 25 languages/);
  assert.match(read('index.html'), /All 25 guide languages/);
  assert.match(read('index.html'), /Its interface supports 20 languages/);
  assert.match(read('best-free-offline-geopdf-apps.html'), /GeoPDF import guides in 25 languages/);
  assert.match(full, /GeoPDF import guides in 25 languages/);
  for (const page of ['start', 'geopdf-maps', 'geotiff-maps', 'qgis-mobile-fieldwork', 'geopdf-classroom']) {
    const url = site + page + '-zh-hant.html';
    assert.ok(short.includes(url));
    assert.ok(full.includes('Source: ' + url));
  }
  assert.match(full, /Télécharger les dossiers d’exercice et les fiches à imprimer dans les 25 langues/);
  assert.doesNotMatch(section, /More printable quick starts|20 languages|3\.2 MB/);
  const labels = [...section.matchAll(/^\| (.+?) \| ZIP \| Exercise \| iPhone[^\n]*Android/gm)].map(m => m[1]);
  assert.deepEqual(labels.sort(), [...expectedLabels].sort());
  for (const lang of langs.slice(8)) {
    const target = read(guide(lang));
    const markup = [...target.matchAll(/<a\s+([^>]+)>([\s\S]*?)<\/a>/g)]
      .find(m => attr(m[1], 'href') === pack(lang));
    assert.ok(markup, lang);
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

test('download assets exist: 25 ZIP packs, 50 PDFs and the combined ZIP', () => {
  for (const file of [...langs.flatMap(lang => [pack(lang), pdf(lang, 'iphone'), pdf(lang, 'android')]), bundle, legacyBundle, originalBundle]) {
    const asset = path.join(root, file);
    assert.ok(fs.statSync(asset).size > 0, file);
    const header = fs.readFileSync(asset).subarray(0, 4);
    assert.equal(header.toString('ascii'), file.endsWith('.zip') ? 'PK\x03\x04' : '%PDF', file);
  }
});

// Read the ZIP central directory and its local entries using Node built-ins.
// This checks the named sheets rather than merely trusting the archive filename.
function zipEntries(file) {
  const data = fs.readFileSync(path.join(root, file));
  const eocd = data.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  assert.ok(eocd >= 0, file + ' missing end of central directory');
  const count = data.readUInt16LE(eocd + 10);
  const end = data.readUInt32LE(eocd + 16) + data.readUInt32LE(eocd + 12);
  let offset = data.readUInt32LE(eocd + 16);
  const entries = new Map();
  for (let i = 0; i < count; i++) {
    assert.equal(data.readUInt32LE(offset), 0x02014b50, file);
    const method = data.readUInt16LE(offset + 10);
    const size = data.readUInt32LE(offset + 20);
    const length = data.readUInt16LE(offset + 28);
    const name = data.toString('utf8', offset + 46, offset + 46 + length);
    const local = data.readUInt32LE(offset + 42);
    assert.equal(data.readUInt32LE(local), 0x04034b50, name);
    const start = local + 30 + data.readUInt16LE(local + 26) + data.readUInt16LE(local + 28);
    const compressed = data.subarray(start, start + size);
    assert.ok(method === 0 || method === 8, name);
    const payload = method === 0 ? compressed : require('node:zlib').inflateRawSync(compressed);
    assert.equal(payload.length, data.readUInt32LE(offset + 24), name);
    assert.ok(!entries.has(name), name + ' duplicate archive entry');
    entries.set(name, payload);
    offset += 46 + length + data.readUInt16LE(offset + 30) + data.readUInt16LE(offset + 32);
  }
  assert.equal(offset, end, file);
  return entries;
}

test('all three printable archives preserve the exact locale sheets and PDF bytes', () => {
  const legacyLangs = langs.filter(lang => lang !== 'zh-Hant');
  const originalLangs = legacyLangs.filter(lang => !['nb', 'sv', 'da', 'fi'].includes(lang));
  for (const [file, archiveLangs] of [[bundle, langs], [legacyBundle, legacyLangs], [originalBundle, originalLangs]]) {
    const entries = zipEntries(file);
    const expected = archiveLangs.flatMap(lang => ['iphone', 'android'].map(platform => [slug(lang) + '/' + path.basename(pdf(lang, platform)), pdf(lang, platform)]));
    assert.deepEqual([...entries.keys()].sort(), expected.map(([name]) => name).sort(), file);
    for (const [name, source] of expected) assert.deepEqual(entries.get(name), fs.readFileSync(path.join(root, source)), name);
  }
});

test('all 25 individual practice packs contain the exact standalone guides and shared exercises', () => {
  const readmes = { de: 'LIES-MICH.txt', fr: 'LISEZ-MOI.txt', es: 'LEEME.txt',
    'pt-BR': 'LEIA-ME.txt', id: 'BACA-DULU.txt', tr: 'ONCE-OKU.txt', ar: 'اقرأني.txt' };
  for (const lang of langs) {
    const file = pack(lang);
    const entries = zipEntries(file);
    assert.ok(entries.get(readmes[lang] || 'START-HERE.txt')?.length > 0, file);
    if (lang === 'zh-Hant') {
      assert.match(entries.get('START-HERE.txt').toString('utf8'), /開啟飛航模式並關閉 Wi-Fi/);
    }
    const sources = [
      pdf(lang, 'iphone'), pdf(lang, 'android'),
      'downloads/mapnero-practice-map.pdf',
      'downloads/mapnero-practice-map-plain.pdf',
      'downloads/mapnero-practice-track.gpx'
    ];
    if (!readmes[lang]) sources.push('downloads/mapnero-practice-map-readme.txt');
    for (const source of sources) {
      const member = path.basename(source);
      assert.deepEqual(entries.get(member), fs.readFileSync(path.join(root, source)), file + ': ' + member);
    }
  }
});

test('Traditional Chinese classroom names the English screenshot import controls', () => {
  const source = read('geopdf-classroom-zh-hant.html');
  assert.match(source, /Import Map，再選擇 Select from Files/);
  assert.match(source, /Add Map，再選擇 Import PDF Map（匯入 PDF 地圖）/);
  assert.match(source, /關閉 Wi-Fi 與行動數據/);
});

test('Traditional Chinese classroom preserves repaired copy, Safari banner and ordinary store attribution together', () => {
  const source = read('geopdf-classroom-zh-hant.html');
  const head = source.match(/<head\b[^>]*>[\s\S]*?<\/head>/i);
  const banner = '<meta name="apple-itunes-app" content="app-id=6758651027, affiliate-data=pt=128311453&amp;ct=safari_banner">';
  const tags = source.match(/<meta\b[^>]*name=["']apple-itunes-app["'][^>]*>/gi) || [];
  assert.deepEqual(tags, [banner]);
  assert.ok(head && head[0].includes(banner));

  assert.match(source, /蒐集現地資料/);
  assert.match(source, /現地資料蒐集/);
  const summary = read('llms-full.txt').split('Source: ' + site + 'geopdf-classroom-zh-hant.html\n')[1];
  assert.ok(summary);
  assert.match(summary.split('\nSource: ')[0], /蒐集現地資料/);

  const links = hrefs(source);
  const apple = new URL(links.find(link => link.startsWith('https://apps.apple.com/')));
  const play = new URL(links.find(link => link.startsWith('https://play.google.com/')));
  assert.equal(apple.searchParams.get('pt'), '128311453');
  assert.equal(apple.searchParams.get('ct'), 'geopdf_classroom_zh_hant');
  assert.equal(apple.searchParams.get('mt'), '8');
  assert.equal(play.searchParams.get('id'), 'com.thenerolabs.mapnero');
  assert.equal(play.searchParams.get('hl'), 'zh-TW');
  assert.equal(play.searchParams.get('utm_source'), 'mapnero_website');
  assert.equal(play.searchParams.get('utm_campaign'), 'geopdf_classroom_zh_hant');
  for (const asset of [pack('zh-Hant'), pdf('zh-Hant', 'iphone'), pdf('zh-Hant', 'android')]) {
    assert.ok(links.includes(asset), asset);
  }
});
