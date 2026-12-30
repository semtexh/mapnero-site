const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const read = name => fs.readFileSync(path.join(__dirname, '..', name), 'utf8');
const plain = html => html.replace(/<[^>]+>/g, '').trim();
const terms = read('terms.html');
const home = read('index.html');
const start = read('start.html');
const mirror = read('llms-full.txt');

// Product contract (mobile source at 8f214e584cc9002b63e35a2e90c78f5089616614):
// iOS: Core/Settings/FreeTierLimits.swift + AppSettings.swift, TierParityTests.
// Android: lib/core/models/app_settings.dart + test/tier_parity_test.dart.
// Imported local files and recorded tracks have no count quota; tile downloads
// are a separate Free quota. Do not treat this as a promise about disk space,
// all file formats, multipage PDFs or other feature availability.
const tierText = (html, name) => {
  const entry = html.match(new RegExp('<li><strong>' + name + '[^<]*</strong>([^<]*)</li>'));
  assert.ok(entry, name);
  return plain(entry[0]);
};
const homeCard = name => {
  const cards = [...home.matchAll(/<div class="tier-card[^"]*">([\s\S]*?)<\/ul>/g)];
  const card = cards.find(([, value]) => value.includes('<div class="tier-name">' + name + '</div>'));
  assert.ok(card, name);
  return card[1];
};
const region = /1 (?:downloaded offline basemap|offline) region \(up to zoom 14\)/;
const track = /(?:GPS track recording with|Record GPS tracks without) (?:no |a )?track-count limit/;

test('terms distinguish local user data from downloaded basemap regions', () => {
  const free = tierText(terms, 'Free');
  assert.match(free, /own supported GeoPDF and GeoTIFF maps locally with no map-count limit/);
  assert.match(free, track);
  assert.match(free, region);
  assert.match(free, /1 active geofence/);
  assert.match(free, /vary by platform and plan/);
  assert.match(tierText(terms, 'Core'), /without a plan-based region-count limit/);
  assert.match(tierText(terms, 'Core'), /25 active geofences/);
  assert.match(tierText(terms, 'Pro'), /no plan-based active-geofence count limit/);
});

test('homepage Free card, FAQ and structured data agree on the distinction', () => {
  const free = homeCard('Free');
  assert.match(free, /Unlimited imports of your own GeoPDF and supported GeoTIFF maps/);
  assert.match(free, track);
  assert.match(free, region);
  assert.match(homeCard('Core'), /no plan-based region-count limit/);
  const faq = home.match(/<dt>Is MapNero free\?<\/dt>\s*<dd>([\s\S]*?)<\/dd>/);
  assert.ok(faq);
  assert.match(faq[1], /own supported maps with no map-count limit/);
  assert.match(faq[1], track);
  assert.match(faq[1], region);
  const schemas = [...home.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
    .flatMap(([, json]) => {
      const data = JSON.parse(json);
      return data['@graph'] || [data];
    });
  const software = schemas.find(item => item['@type'] === 'SoftwareApplication');
  assert.ok(software);
  assert.match(software.description, /own supported GeoPDF and GeoTIFF maps with no map-count limit/);
  assert.match(software.description, /Downloaded basemap regions have separate limits/);
});

test('download page keeps imports unlimited and identifies the Free offline quota', () => {
  const free = start.match(/<h3>Free<\/h3><p>([^<]+)<\/p>/);
  assert.ok(free);
  assert.match(free[1], /own supported GeoPDF and GeoTIFF maps without a map-count limit/);
  assert.match(free[1], track);
  assert.match(start, /Unlimited own-map imports and GPS track recording are included in Free/);
  assert.match(start, /Downloaded basemap regions are separate: 1 offline region \(up to zoom 14\)/);
  assert.match(start, /<h3>Core<\/h3><p>Download additional offline basemap regions/);
  const faq = start.match(/<h3>Is MapNero free\?<\/h3><p>([^<]+)<\/p>/);
  assert.ok(faq);
  assert.match(faq[1], /no map-count limit/);
  assert.match(faq[1], track);
  assert.match(faq[1], region);
  for (const page of [home, start]) {
    assert.match(page, /Multi-page PDF import on Apple platforms requires Pro/);
  }
});

test('AI-readable terms and start mirror the current public copy', () => {
  const termsSection = mirror.split('## Terms of Use — MapNero')[1].split('#### 3.2 Billing')[0];
  for (const tier of ['Free', 'Core', 'Pro', 'Team Solo']) {
    assert.ok(termsSection.includes('- ' + tierText(terms, tier)), tier);
  }
  for (const pattern of [
    /<p class="small">(Unlimited own-map imports[^<]+)<\/p>/,
    /<h3>Free<\/h3><p>([^<]+)<\/p>/,
    /<h3>Core<\/h3><p>([^<]+)<\/p>/,
    /<h3>Is MapNero free\?<\/h3><p>([^<]+)<\/p>/
  ]) {
    const text = start.match(pattern);
    assert.ok(text);
    assert.ok(mirror.includes(text[1]), text[1]);
  }
});

test('obsolete quota and unlimited-everything claims cannot return', () => {
  for (const [name, source] of [['terms', terms], ['home', home], ['start', start], ['AI mirror', mirror]]) {
    assert.doesNotMatch(source, /\b5\s+saved\s+maps\s*\/\s*tracks\b|\bunlimited everything\b/i, name);
  }
});

test('legal tier prices remain the existing US annual reference amounts', () => {
  assert.match(tierText(terms, 'Core'), /^Core \(\$34\.99\/yr\)/);
  assert.match(tierText(terms, 'Pro'), /^Pro \(\$79\.99\/yr\)/);
  assert.match(tierText(terms, 'Team Solo'), /^Team Solo \(\$99\.99\/yr\)/);
});
