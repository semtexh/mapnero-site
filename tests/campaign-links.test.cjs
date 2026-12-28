const test = require('node:test');
const assert = require('node:assert/strict');
const { rewriteHref, campaigns } = require('../assets/campaign-links.js');
const page = 'https://www.mapnero.com/?mn_campaign=youtube_profile';
const apple = 'https://apps.apple.com/app/apple-store/id6758651027?pt=128311453&ct=website_home&mt=8';
const play = 'https://play.google.com/store/apps/details?id=com.thenerolabs.mapnero&utm_source=mapnero_website&utm_campaign=website_home';
test('untagged or unrecognized traffic keeps the original links exactly', () => {
  for (const p of ['https://www.mapnero.com/', 'https://www.mapnero.com/?mn_campaign=constructor', 'https://www.mapnero.com/?mn_campaign=not_a_campaign', 'https://evil.test/?mn_campaign=youtube_profile']) {
    for (const link of [apple, play, 'guides.html?lang=fr#apple/import-map']) assert.equal(rewriteHref(link,p),link);
  }
});
test('ChatGPT web attribution reaches both stores and preserves explicit campaigns', () => {
  const entry = 'https://www.mapnero.com/geopdf-maps.html?utm_source=chatgpt.com';
  const start = rewriteHref('start-id.html#download', entry);
  assert.equal(new URL(start).searchParams.get('mn_campaign'), 'chatgpt_web');
  assert.equal(new URL(start).hash, '#download');
  assert.equal(new URL(rewriteHref(apple, start)).searchParams.get('ct'), 'chatgpt_web');
  const playLink = new URL(rewriteHref(play, start));
  assert.equal(playLink.searchParams.get('utm_source'), 'chatgpt.com');
  assert.equal(playLink.searchParams.get('utm_campaign'), 'chatgpt_web');
  assert.equal(new URL(rewriteHref(apple, entry + '&mn_campaign=youtube_profile')).searchParams.get('ct'), 'youtube_profile');
  assert.equal(rewriteHref(apple, entry.replace('chatgpt.com', 'chatgpt.com.example')), apple);
});
test('campaign crosses homepage, localized guide and store without losing language or anchor', () => {
  const guide = rewriteHref('guides.html?lang=fr#apple/import-map', page);
  const url = new URL(guide);
  assert.equal(url.searchParams.get('lang'),'fr');
  assert.equal(url.hash,'#apple/import-map');
  assert.equal(url.searchParams.get('mn_campaign'),'youtube_profile');
  const a = new URL(rewriteHref(apple,guide));
  assert.equal(a.searchParams.get('pt'),'128311453');
  assert.equal(a.searchParams.get('mt'),'8');
  assert.equal(a.searchParams.get('ct'),'youtube_profile');
  const g = new URL(rewriteHref(play,guide));
  assert.equal(g.searchParams.get('id'),'com.thenerolabs.mapnero');
  assert.equal(g.searchParams.get('utm_source'),'youtube');
  assert.equal(g.searchParams.get('utm_campaign'),'youtube_profile');
});
test('downloads, apps, other stores and unrelated sites stay unchanged', () => {
  for (const link of ['downloads/mapnero-practice-map.pdf','assets/test.png','https://app.mapnero.com/','https://example.org/','https://apps.apple.com/app/id999','https://play.google.com/store/apps/details?id=other.app','mailto:support@thenerolabs.com','#practice-map','javascript:alert(1)']) assert.equal(rewriteHref(link,page),link);
});
test('known campaigns are short, fixed labels and mapping is idempotent', () => {
  for (const [campaign, source] of Object.entries(campaigns)) {
    assert.match(campaign,/^[a-z0-9_]{1,30}$/);
    const p = 'https://www.mapnero.com/geopdf-maps-fr.html?mn_campaign='+campaign;
    const updated=rewriteHref(play,p);
    assert.equal(new URL(updated).searchParams.get('utm_source'),source);
    assert.equal(rewriteHref(updated,p),updated);
  }
});

test('social source survives route, point and QGIS guide links before store handoff', () => {
  for (const path of ['route-builder.html', 'route-builder-id.html', 'route-builder-es.html', 'route-builder-pt-br.html', 'save-field-point-id.html', 'qgis-mobile-fieldwork-id.html', 'qgis-mobile-fieldwork-es.html']) {
    const fromHub = rewriteHref(path, 'https://www.mapnero.com/guides.html?mn_campaign=youtube_profile');
    assert.equal(new URL(fromHub).searchParams.get('mn_campaign'), 'youtube_profile');
    const store = new URL(rewriteHref(play, fromHub));
    assert.equal(store.searchParams.get('id'), 'com.thenerolabs.mapnero');
    assert.equal(store.searchParams.get('utm_source'), 'youtube');
    assert.equal(store.searchParams.get('utm_campaign'), 'youtube_profile');
    assert.equal(new URL(rewriteHref(apple, fromHub)).searchParams.get('ct'), 'youtube_profile');
  }
});

test('Portuguese GeoPDF share has a distinct store campaign and keeps the practice download intact', () => {
  const guide = 'https://www.mapnero.com/geopdf-maps-pt-br.html?mn_campaign=pt_geopdf_x#practice-map';
  const google = new URL(rewriteHref(play + '&hl=pt_BR', guide));
  assert.equal(google.searchParams.get('hl'), 'pt_BR');
  assert.equal(google.searchParams.get('utm_source'), 'x');
  assert.equal(google.searchParams.get('utm_campaign'), 'pt_geopdf_x');
  assert.equal(new URL(rewriteHref(apple, guide)).searchParams.get('ct'), 'pt_geopdf_x');
  assert.equal(rewriteHref('downloads/mapnero-practice-map.pdf', guide), 'downloads/mapnero-practice-map.pdf');
  assert.equal(rewriteHref('#practice-map', guide), '#practice-map');
});


test('download introduction preserves known campaign through guide and both stores', () => {
  for (const campaign of ['x_profile', 'linkedin_profile']) {
    const start = rewriteHref('start.html', 'https://www.mapnero.com/?mn_campaign='+campaign);
    assert.equal(new URL(start).searchParams.get('mn_campaign'), campaign);
    assert.equal(new URL(rewriteHref(apple, start)).searchParams.get('ct'), campaign);
    assert.equal(new URL(rewriteHref(play, start)).searchParams.get('utm_campaign'), campaign);
    const practice = new URL(rewriteHref('geopdf-maps.html#practice-map', start));
    assert.equal(practice.hash, '#practice-map');
    assert.equal(practice.searchParams.get('mn_campaign'), campaign);
    assert.equal(rewriteHref('#download', start), '#download');
    assert.equal(rewriteHref('#plans', start), '#plans');
  }
  assert.equal(rewriteHref(play, 'https://www.mapnero.com/start.html?mn_campaign=unknown'), play);
  const html = require('node:fs').readFileSync(require('node:path').join(__dirname,'../start.html'),'utf8');
  assert.match(html, /src="assets\/campaign-links\.js[^"]*" defer/);
});


test('language changes preserve a known source through download introduction and local practice guide', () => {
  for (const [path, guide, language] of [
    ['start-id.html', 'geopdf-maps-id.html', 'id'],
    ['start-pt-br.html', 'geopdf-maps-pt-br.html', 'pt']
  ]) {
    const localized = rewriteHref(path, 'https://www.mapnero.com/start.html?mn_campaign=instagram_profile');
    assert.equal(new URL(localized).searchParams.get('mn_campaign'), 'instagram_profile');
    assert.equal(new URL(rewriteHref(apple, localized)).searchParams.get('ct'), 'instagram_profile');
    assert.equal(new URL(rewriteHref(play, localized)).searchParams.get('utm_source'), 'instagram');
    const practice = new URL(rewriteHref(guide+'#practice-map', localized));
    assert.equal(practice.searchParams.get('mn_campaign'), 'instagram_profile');
    assert.equal(practice.hash, '#practice-map');
    const manual = new URL(rewriteHref('guides.html?lang='+language, localized));
    assert.equal(manual.searchParams.get('lang'), language);
    assert.equal(manual.searchParams.get('mn_campaign'), 'instagram_profile');
    assert.equal(rewriteHref('#download', localized), '#download');
    assert.equal(rewriteHref('start.html', localized), 'https://www.mapnero.com/start.html?mn_campaign=instagram_profile');
  }
});

test('Avenza comparison links retain the campaign through locale changes and both stores', () => {
  const { readFileSync } = require('node:fs');
  const { join } = require('node:path');
  const paths = [
    ['avenza-alternative.html', 'geopdf-maps.html', 'start.html', ''],
    ['avenza-alternative-es.html', 'geopdf-maps-es.html', 'start-es.html', 'es'],
    ['avenza-alternative-id.html', 'geopdf-maps-id.html', 'start-id.html', 'id'],
    ['avenza-alternative-pt-br.html', 'geopdf-maps-pt-br.html', 'start-pt-br.html', 'pt_BR']
  ];
  for (const [comparison, guide, start, locale] of paths) {
    for (const filename of [comparison, guide, start]) {
      const html = readFileSync(join(__dirname, '..', filename), 'utf8');
      assert.match(html, /src="assets\/campaign-links\.js\?v=[0-9]{8}-[a-z0-9-]+" defer/);
    }
    const campaign = 'instagram_profile';
    const viaGuide = rewriteHref(comparison, 'https://www.mapnero.com/' + guide + '?mn_campaign=' + campaign);
    assert.equal(new URL(viaGuide).searchParams.get('mn_campaign'), campaign);
    const viaLocale = rewriteHref(comparison, 'https://www.mapnero.com/avenza-alternative.html?mn_campaign=' + campaign);
    assert.equal(viaLocale, viaGuide);
    const download = new URL(rewriteHref(start + '#download', viaLocale));
    assert.equal(download.hash, '#download');
    assert.equal(download.searchParams.get('mn_campaign'), campaign);
    const localPlay = locale ? play + '&hl=' + locale : play;
    for (const page of [viaLocale, download.href]) {
      const trackedPlay = new URL(rewriteHref(localPlay, page));
      assert.equal(trackedPlay.searchParams.get('hl'), locale || null);
      assert.equal(trackedPlay.searchParams.get('utm_campaign'), campaign);
      assert.equal(trackedPlay.searchParams.get('utm_source'), 'instagram');
      assert.equal(new URL(rewriteHref(apple, page)).searchParams.get('ct'), campaign);
    }
    assert.equal(rewriteHref(localPlay, 'https://www.mapnero.com/' + comparison), localPlay);
    const pdf = 'downloads/mapnero-practice-map.pdf';
    assert.equal(rewriteHref(pdf, viaLocale), pdf);
  }
});

test('all localized download pages keep a known campaign when a reader switches languages', () => {
  const source = 'https://www.mapnero.com/start.html?mn_campaign=instagram_profile';
  for (const locale of ['ar', 'de', 'es', 'fr', 'hi', 'id', 'it', 'pt-br', 'ru', 'tr', 'uk', 'ur']) {
    const localized = new URL(rewriteHref(`start-${locale}.html`, source), source);
    assert.equal(localized.searchParams.get('mn_campaign'), 'instagram_profile', locale);
    assert.equal(new URL(rewriteHref(apple, localized.href)).searchParams.get('ct'), 'instagram_profile', locale);
    const playLocale = locale === 'pt-br' ? 'pt_BR' : locale;
    const playLink = new URL(rewriteHref(play + '&hl=' + playLocale, localized.href));
    assert.equal(playLink.searchParams.get('hl'), playLocale, locale);
    assert.equal(playLink.searchParams.get('utm_source'), 'instagram', locale);
    assert.equal(playLink.searchParams.get('utm_campaign'), 'instagram_profile', locale);
  }
});

test('German, Turkish and Arabic GeoPDF links retain a known campaign and the heading anchor', () => {
  const source = 'https://www.mapnero.com/geopdf-maps.html?mn_campaign=github_readme';
  for (const locale of ['de', 'tr', 'ar']) {
    const localized = new URL(rewriteHref(`geopdf-maps-${locale}.html#practice-map`, source), source);
    assert.equal(localized.searchParams.get('mn_campaign'), 'github_readme');
    assert.equal(localized.hash, '#practice-map');
    assert.equal(new URL(rewriteHref(apple, localized.href)).searchParams.get('ct'), 'github_readme');
    assert.equal(new URL(rewriteHref(`start-${locale}.html`, localized.href)).searchParams.get('mn_campaign'), 'github_readme');
  }
});

test('free GeoPDF comparison hands off its campaign and preserves an incoming source', () => {
  const { readFileSync } = require('node:fs');
  const { join } = require('node:path');
  const comparison = 'best-free-offline-geopdf-apps.html';
  const html = readFileSync(join(__dirname, '..', comparison), 'utf8');
  const organic = 'best_free_geopdf_apps';
  assert.match(html, /src="assets\/campaign-links\.js[^"]*" defer/);
  assert.match(html, /href="start\.html\?mn_campaign=best_free_geopdf_apps#download"/);
  assert.match(html, /href="geopdf-maps\.html\?mn_campaign=best_free_geopdf_apps#import-steps"/);
  assert.match(html, /&amp;ct=best_free_geopdf_apps/);
  assert.match(html, /&amp;utm_campaign=best_free_geopdf_apps/);

  const organicStart = 'https://www.mapnero.com/start.html?mn_campaign=' + organic;
  assert.equal(new URL(rewriteHref(apple, organicStart)).searchParams.get('ct'), organic);
  assert.equal(new URL(rewriteHref(play, organicStart)).searchParams.get('utm_campaign'), organic);
  const incoming = 'youtube_profile';
  const viaComparison = rewriteHref(comparison, 'https://www.mapnero.com/geopdf-maps.html?mn_campaign=' + incoming);
  assert.equal(new URL(viaComparison).searchParams.get('mn_campaign'), incoming);
  const guide = new URL(rewriteHref('geopdf-maps.html?mn_campaign=' + organic + '#import-steps', viaComparison));
  assert.equal(guide.searchParams.get('mn_campaign'), incoming);
  assert.equal(guide.hash, '#import-steps');
  assert.equal(new URL(rewriteHref(apple, viaComparison)).searchParams.get('ct'), incoming);
  assert.equal(new URL(rewriteHref(play, viaComparison)).searchParams.get('utm_campaign'), incoming);
  const otherApp = 'https://apps.apple.com/us/app/mapcheck-offline-geotif-pdf/id6761805550';
  assert.equal(rewriteHref(otherApp, viaComparison), otherApp);
  assert.equal(rewriteHref('downloads/mapnero-practice-map.pdf', viaComparison), 'downloads/mapnero-practice-map.pdf');
});

test('Brazilian GeoPDF comparison attributes direct downloads and preserves incoming campaigns', () => {
  const { readFileSync } = require('node:fs');
  const { join } = require('node:path');
  const root = 'https://www.mapnero.com/';
  const comparison = 'apps-geopdf-gratis-pt-br.html';
  const campaign = 'best_free_geopdf_apps_pt_br';
  const html = readFileSync(join(__dirname, '..', comparison), 'utf8');
  assert.match(html, /ct=best_free_geopdf_apps_pt_br/);
  assert.match(html, /hl=pt_BR&amp;utm_source=mapnero_website&amp;utm_campaign=best_free_geopdf_apps_pt_br/);
  assert.match(html, /href="geopdf-maps-pt-br\.html\?mn_campaign=best_free_geopdf_apps_pt_br#import-steps"/);

  const fromSocial = rewriteHref(comparison, root + 'geopdf-maps-pt-br.html?mn_campaign=pt_geopdf_x');
  assert.equal(new URL(fromSocial).searchParams.get('mn_campaign'), 'pt_geopdf_x');
  assert.equal(new URL(rewriteHref(apple, fromSocial)).searchParams.get('ct'), 'pt_geopdf_x');
  assert.equal(new URL(rewriteHref(play, fromSocial)).searchParams.get('utm_campaign'), 'pt_geopdf_x');
  const start = root + 'start-pt-br.html?mn_campaign=' + campaign;
  assert.equal(new URL(rewriteHref(apple, start)).searchParams.get('ct'), campaign);
  assert.equal(new URL(rewriteHref(play, start)).searchParams.get('utm_campaign'), campaign);
  const guide = root + 'geopdf-maps-pt-br.html?mn_campaign=' + campaign;
  const route = new URL(rewriteHref(apple, guide));
  assert.equal(route.searchParams.get('ct'), campaign);
  const competitor = 'https://apps.apple.com/br/app/mapcheck-offline-geotif-pdf/id6761805550';
  assert.equal(rewriteHref(competitor, fromSocial), competitor);
});

test('Spanish GeoPDF comparison leads to the localized guide and retains the source on both stores', () => {
  const root = 'https://www.mapnero.com/';
  const campaign = 'best_free_geopdf_apps_es';
  const comparison = new URL(rewriteHref('apps-geopdf-gratis-es.html', root + '?mn_campaign=github_readme'));
  assert.equal(comparison.searchParams.get('mn_campaign'), 'github_readme');
  const target = new URL(rewriteHref('geopdf-maps-es.html?mn_campaign=' + campaign + '#import-steps', comparison.href));
  assert.equal(target.pathname, '/geopdf-maps-es.html');
  assert.equal(target.hash, '#import-steps');
  assert.equal(new URL(rewriteHref(apple, target.href)).searchParams.get('ct'), 'github_readme');
  assert.equal(new URL(rewriteHref(play, target.href)).searchParams.get('utm_campaign'), 'github_readme');
  const direct = root + 'start-es.html?mn_campaign=' + campaign;
  assert.equal(new URL(rewriteHref(apple, direct)).searchParams.get('ct'), campaign);
  assert.equal(new URL(rewriteHref(play, direct)).searchParams.get('utm_campaign'), campaign);
});

test('Indonesian GeoPDF comparison passes the incoming source to the guide and both stores', () => {
  const root = 'https://www.mapnero.com/';
  const campaign = 'best_free_geopdf_apps_id';
  const name = 'aplikasi-geopdf-gratis-id.html';
  const tagged = rewriteHref(name, root + 'geopdf-maps-id.html?mn_campaign=reddit_profile');
  const guide = new URL(rewriteHref('geopdf-maps-id.html?mn_campaign=' + campaign + '#find-real-map', tagged));
  assert.equal(guide.hash, '#find-real-map');
  assert.equal(guide.searchParams.get('mn_campaign'), 'reddit_profile');
  assert.equal(new URL(rewriteHref(apple, guide.href)).searchParams.get('ct'), 'reddit_profile');
  assert.equal(new URL(rewriteHref(play, guide.href)).searchParams.get('utm_source'), 'reddit');
  const start = root + 'start-id.html?mn_campaign=' + campaign;
  assert.equal(new URL(rewriteHref(apple, start)).searchParams.get('ct'), campaign);
  assert.equal(new URL(rewriteHref(play, start)).searchParams.get('utm_campaign'), campaign);
});

test('Spanish measurement guide keeps the source and language through the store links', () => {
  const spanish = new URL(rewriteHref('measure-map-distance-es.html', 'https://www.mapnero.com/guides.html?lang=es&mn_campaign=github_readme'));
  assert.equal(spanish.pathname, '/measure-map-distance-es.html');
  assert.equal(spanish.searchParams.get('mn_campaign'), 'github_readme');
  const store = new URL(rewriteHref(play + '&hl=es', spanish.href));
  assert.equal(store.searchParams.get('hl'), 'es');
  assert.equal(store.searchParams.get('utm_campaign'), 'github_readme');
  assert.equal(store.searchParams.get('utm_source'), 'github');
  assert.equal(new URL(rewriteHref(apple, spanish.href)).searchParams.get('ct'), 'github_readme');
  const steps = new URL(rewriteHref('guides.html?lang=es#android/measure-cogo-buffer', spanish.href));
  assert.equal(steps.searchParams.get('lang'), 'es');
  assert.equal(steps.searchParams.get('mn_campaign'), 'github_readme');
  assert.equal(steps.hash, '#android/measure-cogo-buffer');
});

test('File Geodatabase sample guide retains the visit source through both stores', () => {
  const start = 'https://www.mapnero.com/start.html?mn_campaign=github_readme';
  const guide = new URL(rewriteHref('file-geodatabase.html', start));
  assert.equal(guide.pathname, '/file-geodatabase.html');
  assert.equal(guide.searchParams.get('mn_campaign'), 'github_readme');
  assert.equal(new URL(rewriteHref(apple, guide)).searchParams.get('ct'), 'github_readme');
  assert.equal(new URL(rewriteHref(play, guide)).searchParams.get('utm_campaign'), 'github_readme');
  const sample = 'downloads/mapnero-practice-island.gdb.zip';
  assert.equal(rewriteHref(sample, guide), sample);

  for (const [suffix, language] of [['tr', 'tr'], ['es', 'es'], ['id', 'id'], ['pt-br', 'pt_BR']]) {
    const page = new URL(rewriteHref('file-geodatabase-' + suffix + '.html', guide));
    assert.equal(page.searchParams.get('mn_campaign'), 'github_readme');
    const shop = new URL(play);
    shop.searchParams.set('hl', language);
    const localized = new URL(rewriteHref(shop.href, page));
    assert.equal(localized.searchParams.get('hl'), language);
    assert.equal(localized.searchParams.get('utm_campaign'), 'github_readme');
    assert.equal(rewriteHref(sample, page), sample);
  }
});

test('SaaSHub practice link identifies the two store handoffs and leaves the PDF untouched', () => {
  const guide = 'https://www.mapnero.com/geopdf-maps.html?mn_campaign=saashub_profile#practice-map';
  const appleTarget = new URL(rewriteHref(apple, guide));
  const playTarget = new URL(rewriteHref(play, guide));
  assert.equal(appleTarget.searchParams.get('ct'), 'saashub_profile');
  assert.equal(appleTarget.searchParams.get('pt'), '128311453');
  assert.equal(playTarget.searchParams.get('utm_source'), 'saashub');
  assert.equal(playTarget.searchParams.get('utm_campaign'), 'saashub_profile');
  assert.equal(rewriteHref('downloads/mapnero-practice-map.pdf', guide), 'downloads/mapnero-practice-map.pdf');
});

test('source survives the interactive demo and its practice guide', () => {
  const campaign = 'youtube_profile';
  const demo = new URL(rewriteHref('demo.html#field-game', page));
  assert.equal(demo.hash, '#field-game');
  assert.equal(demo.searchParams.get('mn_campaign'), campaign);
  const practiceLink = 'geopdf-maps.html?mn_campaign=website_demo_practice#practice-map';
  const practice = new URL(rewriteHref(practiceLink, demo.href));
  assert.equal(practice.hash, '#practice-map');
  assert.equal(practice.searchParams.get('mn_campaign'), campaign);
  const untaggedDemo = 'https://www.mapnero.com/demo.html';
  assert.equal(rewriteHref(practiceLink, untaggedDemo), practiceLink);
  assert.equal(new URL(rewriteHref(apple, practice.href)).searchParams.get('ct'), campaign);
  assert.equal(new URL(rewriteHref(play, practice.href)).searchParams.get('utm_campaign'), campaign);
});

test('GeoPDF classroom traffic reaches both store buttons from the download page', () => {
  const source = 'https://www.mapnero.com/geopdf-classroom.html?mn_campaign=geopdf_classroom';
  const start = rewriteHref('start.html#download', source);
  assert.equal(new URL(start).hash, '#download');
  assert.equal(new URL(rewriteHref(apple, start)).searchParams.get('ct'), 'geopdf_classroom');
  assert.equal(new URL(rewriteHref(play, start)).searchParams.get('utm_campaign'), 'geopdf_classroom');
});

test('French comparison retains its own attribution after the visitor opens the guide', () => {
  const tag = 'best_free_geopdf_apps_fr';
  const guide = 'https://www.mapnero.com/geopdf-maps-fr.html?mn_campaign=' + tag + '#import-steps';
  assert.equal(new URL(rewriteHref(apple, guide)).searchParams.get('ct'), tag);
  const localizedPlay = new URL(rewriteHref(play + '&hl=fr', guide));
  assert.equal(localizedPlay.searchParams.get('utm_campaign'), tag);
  assert.equal(localizedPlay.searchParams.get('utm_source'), 'mapnero_website');
  assert.equal(localizedPlay.searchParams.get('hl'), 'fr');
});

test('tagged links to public pages keep their campaign names recognized', () => {
  const { readdirSync, readFileSync } = require('node:fs');
  const { join } = require('node:path');
  const root = join(__dirname, '..');
  const publicPages = readdirSync(root).filter((name) => name.endsWith('.html'));
  const html = new Map(publicPages.map((name) => [name, readFileSync(join(root, name), 'utf8')]));
  let checked = 0;

  for (const [name, source] of html) {
    for (const [, href] of source.matchAll(/\bhref="([^"]*[?&]mn_campaign=[^"]*)"/g)) {
      const url = new URL(href.replaceAll('&amp;', '&'), new URL(name, 'https://www.mapnero.com/'));
      const target = html.get(url.pathname.slice(1) || 'index.html');
      if (url.hostname !== 'www.mapnero.com' || !target) continue;

      assert.ok(Object.hasOwn(campaigns, url.searchParams.get('mn_campaign')), name + ' → ' + href);
      assert.match(target, /src="assets\/campaign-links\.js\?v=/, name + ' → ' + href);
      checked += 1;
    }
  }
  assert.ok(checked > 0);
});

test('home and GeoPDF campaign labels survive explicit guide and store handoffs', () => {
  for (const campaign of ['website_home', 'geopdf_maps']) {
    const source = 'https://www.mapnero.com/start.html?mn_campaign=' + campaign;
    const guide = new URL(rewriteHref('geopdf-maps.html#import-steps', source));
    assert.equal(guide.hash, '#import-steps');
    assert.equal(guide.searchParams.get('mn_campaign'), campaign);
    assert.equal(new URL(rewriteHref(apple, guide.href)).searchParams.get('ct'), campaign);
    assert.equal(new URL(rewriteHref(play, guide.href)).searchParams.get('utm_campaign'), campaign);
  }
  const incoming = 'https://www.mapnero.com/?mn_campaign=youtube_profile';
  assert.equal(new URL(rewriteHref('start.html?mn_campaign=website_home#download', incoming)).searchParams.get('mn_campaign'), 'youtube_profile');
});

test('homepage language links use the same campaign on the actual store badges', () => {
  const { readFileSync } = require('node:fs');
  const { join } = require('node:path');
  const read = (name) => readFileSync(join(__dirname, '..', name), 'utf8');
  const links = [...read('index.html').matchAll(/href="(start[^"]*\?mn_campaign=website_home#download)" lang=/g)];
  assert.equal(links.length, 25);
  assert.equal(new Set(links.map(([, href]) => href)).size, 25);

  for (const [, href] of links) {
    const page = new URL(href, 'https://www.mapnero.com/');
    const html = read(page.pathname.slice(1));
    assert.match(html, /\bid="download"/);
    assert.match(html, /src="assets\/campaign-links\.js\?v=/);
    const stores = [...html.matchAll(/href="(https:\/\/(?:apps\.apple\.com|play\.google\.com)\/[^"]+)"/g)];
    const tracked = new Map(stores.map(([, link]) => {
      const original = new URL(link.replaceAll('&amp;', '&'));
      const target = new URL(rewriteHref(original.href, page));
      assert.equal(target.searchParams.get('hl'), original.searchParams.get('hl'));
      return [target.hostname, target];
    }));
    assert.equal(tracked.get('apps.apple.com').searchParams.get('pt'), '128311453', href);
    assert.equal(tracked.get('apps.apple.com').searchParams.get('ct'), 'website_home', href);
    assert.equal(tracked.get('play.google.com').searchParams.get('utm_source'), 'mapnero_website', href);
    assert.equal(tracked.get('play.google.com').searchParams.get('utm_campaign'), 'website_home', href);
  }
});

test('pricing and video links retain their default campaign and honor an incoming source', () => {
  const { readFileSync } = require('node:fs');
  const { join } = require('node:path');
  const read = (name) => readFileSync(join(__dirname, '..', name), 'utf8');
  const origin = 'https://www.mapnero.com';
  const videoPath = '/watch-geopdf-fieldwork.html';
  const video = read(videoPath.slice(1));
  const [, download] = video.match(/href="(start\.html\?mn_campaign=geopdf_watch#download)"/);
  const defaultStart = new URL(rewriteHref(download, origin + videoPath), origin);
  assert.equal(new URL(rewriteHref(apple, defaultStart)).searchParams.get('ct'), 'geopdf_watch');
  assert.equal(new URL(rewriteHref(play, defaultStart)).searchParams.get('utm_campaign'), 'geopdf_watch');
  const fromYouTube = new URL(rewriteHref(download, origin + videoPath + '?mn_campaign=youtube_profile'));
  assert.equal(fromYouTube.searchParams.get('mn_campaign'), 'youtube_profile');

  for (const [file, campaign] of [['geopdf-maps.html', 'geopdf_maps'], ['avenza-alternative.html', 'avenza_alternative']]) {
    const source = origin + '/' + file;
    const pricingLink = '/?mn_campaign=' + campaign + '#pricing';
    assert.ok(read(file).includes('href="' + pricingLink + '"'));
    const pricing = new URL(rewriteHref(pricingLink, source), origin);
    assert.equal(pricing.pathname, '/');
    assert.equal(pricing.hash, '#pricing');
    assert.equal(new URL(rewriteHref(apple, pricing)).searchParams.get('ct'), campaign);
    assert.equal(new URL(rewriteHref(play, pricing)).searchParams.get('utm_campaign'), campaign);
  }
});

test('Nordic download pages and regional sample links retain the campaign', () => {
  for (const [locale, anchor] of [['nb', 'n50-sample'], ['sv', 'local-satellite-map'], ['da', 'local-satellite-map'], ['fi', 'local-satellite-map']]) {
    const source = 'https://www.mapnero.com/?mn_campaign=linkedin_profile';
    const localized = rewriteHref(`start-${locale}.html#download`, source);
    assert.equal(new URL(localized).searchParams.get('mn_campaign'), 'linkedin_profile');
    const sample = new URL(rewriteHref(`geopdf-maps-${locale}.html#${anchor}`, localized));
    assert.equal(sample.hash, `#${anchor}`);
    assert.equal(sample.searchParams.get('mn_campaign'), 'linkedin_profile');
    assert.equal(new URL(rewriteHref(apple, sample)).searchParams.get('ct'), 'linkedin_profile');
    assert.equal(new URL(rewriteHref(play, sample)).searchParams.get('utm_campaign'), 'linkedin_profile');
  }
});

test('all 25 localized GeoTIFF pages preserve the known campaign through guide, language and both stores', () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const root = path.join(__dirname, '..');
  const names = fs.readdirSync(root).filter(name => /^geotiff-maps(?:-[a-z-]+)?\.html$/.test(name));
  assert.equal(names.length, 25);
  for (const name of names) {
    const guide = 'https://www.mapnero.com/guides.html?mn_campaign=linkedin_profile';
    const entry = new URL(rewriteHref(name + '#practice-map', guide));
    assert.equal(entry.searchParams.get('mn_campaign'), 'linkedin_profile', name);
    assert.equal(entry.hash, '#practice-map');
    const html = fs.readFileSync(path.join(root, name), 'utf8');
    const locale = name.replace(/^geotiff-maps-?/, '').replace('.html', '');
    for (const [, raw] of html.matchAll(/href="(https:\/\/play\.google\.com\/store\/apps\/details[^"<>]+)"/g)) {
      const store = new URL(raw.replaceAll('&amp;', '&'));
      const tracked = new URL(rewriteHref(store.href, entry.href));
      assert.equal(tracked.searchParams.get('id'), 'com.thenerolabs.mapnero');
      assert.equal(tracked.searchParams.get('utm_campaign'), 'linkedin_profile');
      assert.equal(tracked.searchParams.get('utm_source'), 'linkedin');
      if (locale) {
        const start = fs.readFileSync(path.join(root, `start-${locale}.html`), 'utf8');
        const localeLink = start.match(/href="(https:\/\/play\.google\.com\/store\/apps\/details[^"<>]+)"/);
        assert.ok(localeLink, name);
        const expected = new URL(localeLink[1].replaceAll('&amp;', '&')).searchParams.get('hl');
        assert.equal(tracked.searchParams.get('hl'), expected, name);
      }
      assert.equal(tracked.searchParams.get('hl'), store.searchParams.get('hl'));
    }
    assert.equal(new URL(rewriteHref(apple, entry.href)).searchParams.get('ct'), 'linkedin_profile');
    assert.equal(rewriteHref('downloads/mapnero-practice-map.tif', entry.href), 'downloads/mapnero-practice-map.tif');
  }
});

test('all 25 QGIS guide locales retain the known source to both stores and leave sample downloads alone', () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const root = path.join(__dirname, '..');
  const files = fs.readdirSync(root).filter(name => /^qgis-mobile-fieldwork(?:-[a-z-]+)?\.html$/.test(name));
  assert.equal(files.length,25);
  for (const file of files) {
    const guide = new URL(rewriteHref(file+'#sample-files','https://www.mapnero.com/guides.html?mn_campaign=linkedin_profile'));
    assert.equal(guide.searchParams.get('mn_campaign'),'linkedin_profile',file);
    assert.equal(guide.hash,'#sample-files');
    const html=fs.readFileSync(path.join(root,file),'utf8');
    const locale=file.replace(/^qgis-mobile-fieldwork-?/,'').replace('.html','');
    const playLinks=[...html.matchAll(/href="(https:\/\/play\.google\.com\/store\/apps\/details[^"<>]+)"/g)];
    assert.ok(playLinks.length,file);
    for(const [,raw] of playLinks) {
      const previous=new URL(raw.replaceAll('&amp;','&'));
      const tracked=new URL(rewriteHref(previous.href,guide.href));
      assert.equal(tracked.searchParams.get('id'),'com.thenerolabs.mapnero');
      assert.equal(tracked.searchParams.get('utm_source'),'linkedin');
      assert.equal(tracked.searchParams.get('utm_campaign'),'linkedin_profile');
      if(locale) assert.ok(tracked.searchParams.get('hl'),file);
      assert.equal(tracked.searchParams.get('hl'),previous.searchParams.get('hl'));
    }
    assert.equal(new URL(rewriteHref(apple,guide.href)).searchParams.get('ct'),'linkedin_profile');
    const sample='assets/field-guides/qgis-three-points/QGIS-GeoJSON-3points.geojson';
    assert.equal(rewriteHref(sample,guide.href),sample);
  }
});

test('Traditional Chinese classroom keeps Taiwan locale and campaign attribution', () => {
  const source = 'https://www.mapnero.com/geopdf-classroom.html?mn_campaign=geopdf_classroom';
  const localized = rewriteHref('geopdf-classroom-zh-hant.html#fieldwork', source);
  assert.equal(new URL(localized).hash, '#fieldwork');
  assert.equal(new URL(localized).searchParams.get('mn_campaign'), 'geopdf_classroom');
  assert.equal(new URL(rewriteHref(apple, localized)).searchParams.get('ct'), 'geopdf_classroom');
  const google = new URL(rewriteHref(play + '&hl=zh-TW', localized));
  assert.equal(google.searchParams.get('hl'), 'zh-TW');
  assert.equal(google.searchParams.get('utm_campaign'), 'geopdf_classroom');
  const localCampaign = 'geopdf_classroom_zh_hant';
  const direct = 'https://www.mapnero.com/geopdf-classroom-zh-hant.html?mn_campaign=' + localCampaign;
  assert.equal(new URL(rewriteHref(apple, direct)).searchParams.get('ct'), localCampaign);
  assert.equal(new URL(rewriteHref(play + '&hl=zh-TW', direct)).searchParams.get('utm_campaign'), localCampaign);
  assert.equal(rewriteHref('https://gis.ardswc.gov.tw/', direct), 'https://gis.ardswc.gov.tw/');
  assert.equal(rewriteHref('downloads/mapnero-practice-map.pdf', direct), 'downloads/mapnero-practice-map.pdf');
  const html = require('node:fs').readFileSync(require('node:path').join(__dirname,'../geopdf-classroom-zh-hant.html'),'utf8');
  assert.match(html, /<html lang="zh-Hant"/);
  assert.match(html, /ct=geopdf_classroom_zh_hant/);
  assert.match(html, /hl=zh-TW&amp;utm_source=mapnero_website&amp;utm_campaign=geopdf_classroom_zh_hant/);
});

test('Traditional Chinese locale is reciprocal, separately attributed, and keeps simplified Chinese', () => {
  const fs = require('node:fs'), path = require('node:path'), root = path.join(__dirname,'..');
  const read = n => fs.readFileSync(path.join(root,n),'utf8');
  for(const family of ['start','geopdf-maps','geotiff-maps','qgis-mobile-fieldwork']) {
    const zh = family+'-zh-hant.html', cn = family+'-zh-hans.html';
    const source=read(zh);
    assert.match(source, /<html lang="zh-Hant"/);
    assert.ok(source.includes('hreflang="zh-Hans" href="https://www.mapnero.com/'+cn+'"'),zh);
    assert.match(source, /hl=zh-TW/);
    for(const file of fs.readdirSync(root).filter(n=>n===family+'.html'||n.startsWith(family+'-')&&n.endsWith('.html'))) {
      const html=read(file);
      assert.ok(html.includes('hreflang="zh-Hant" href="https://www.mapnero.com/'+zh+'"'),file);
      assert.ok(html.includes('href="'+zh+'"'),file);
    }
    const url = rewriteHref(zh+'#practice-map','https://www.mapnero.com/guides.html?mn_campaign=linkedin_profile');
    assert.equal(new URL(url).searchParams.get('mn_campaign'),'linkedin_profile');
    assert.equal(new URL(rewriteHref(play+'&hl=zh-TW',url)).searchParams.get('hl'),'zh-TW');
    assert.equal(new URL(rewriteHref(apple,url)).searchParams.get('ct'),'linkedin_profile');
  }
  const classroom=read('geopdf-classroom.html');
  assert.match(classroom,/50 print sheets in 25 languages/);
  for(const name of ['mapnero-iphone-first-map-zh-hant.pdf','mapnero-android-first-map-zh-hant.pdf','mapnero-geopdf-practice-pack-zh-hant.zip','mapnero-geopdf-print-guides-25-languages.zip']) {
    assert.ok(fs.existsSync(path.join(root,'downloads',name)), name);
    assert.ok(classroom.includes(name),name);
  }
});


test('Safari Smart App Banner campaign is separate and covers all 25 site locales', () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const root = path.join(__dirname, '..');
  const names = fs.readdirSync(root).filter(name => name.endsWith('.html'));
  const locales = ['', '-af', '-ar', '-da', '-de', '-el', '-es', '-fi', '-fr', '-hi', '-id', '-it', '-ja', '-ko', '-ms', '-nb', '-pl', '-pt-br', '-ru', '-sv', '-tr', '-uk', '-ur', '-zh-hans', '-zh-hant'];
  // Pin every page shipped with the original 118-banner rollout, including
  // comparison and GPS-track pages outside the four localized guide families.
  const expected = new Set([
    'index.html', 'geopdf-classroom-zh-hant.html',
    'aplikasi-geopdf-gratis-id.html', 'applications-geopdf-gratuites.html',
    'apps-geopdf-gratis-es.html', 'apps-geopdf-gratis-pt-br.html',
    'avenza-alternative.html', 'avenza-alternative-de.html',
    'avenza-alternative-es.html', 'avenza-alternative-id.html',
    'avenza-alternative-pt-br.html', 'avenza-alternative-tr.html',
    'best-free-offline-geopdf-apps.html', 'offline-gps-tracks.html',
    'offline-gps-tracks-es.html', 'offline-gps-tracks-id.html',
    'offline-gps-tracks-pt-br.html', 'ucretsiz-geopdf-uygulamalari.html'
  ]);
  for (const family of ['start', 'geopdf-maps', 'geotiff-maps', 'qgis-mobile-fieldwork']) {
    for (const locale of locales) expected.add(family + locale + '.html');
  }
  assert.equal(expected.size, 118);
  for (const name of expected) assert.ok(names.includes(name), name);
  for (const name of names) {
    const html = fs.readFileSync(path.join(root, name), 'utf8');
    const tags = html.match(/<meta\b[^>]*name=["']apple-itunes-app["'][^>]*>/gi) || [];
    if (expected.has(name) || tags.length) {
      assert.equal(tags.length, 1, name);
      assert.equal(tags[0], '<meta name="apple-itunes-app" content="app-id=6758651027, affiliate-data=pt=128311453&amp;ct=safari_banner">', name);
      const head = html.match(/<head\b[^>]*>[\s\S]*?<\/head>/i);
      assert.ok(head && head[0].includes(tags[0]), name);
    }
    // The banner token must not be used by normal App Store or Google Play links.
    for (const href of html.matchAll(/href=["']([^"']+)["']/gi)) {
      assert.ok(!/\b(?:ct|utm_campaign)=safari_banner(?:[&#]|$)/i.test(href[1]), name);
    }
  }
});
