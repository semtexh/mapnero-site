const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const read = name => fs.readFileSync(path.join(root, name), 'utf8');
const supportAddress = 'support@thenerolabs.com';
const retiredAddress = 'support' + '@mapnero.com';

test('support and deletion pages use the valid support mailbox in text and mailto links', () => {
  for (const name of ['support.html', 'delete-account.html']) {
    const html = read(name);
    assert.ok(html.includes(supportAddress), name);
    assert.ok(!html.includes(retiredAddress), name);
    const recipients = [...html.matchAll(/href="mailto:([^"?]+)/g)].map(match => match[1]);
    assert.ok(recipients.length > 0, name);
    assert.ok(recipients.every(recipient => recipient === supportAddress), name);
  }
  assert.ok(read('support.html').includes('mailto:' + supportAddress + '?subject=MapNero%20Support'));
  assert.ok(read('delete-account.html').includes('mailto:' + supportAddress + '?subject=MapNero%20Account%20Deletion%20Request'));
});

test('AI-readable site text uses the same support mailbox', () => {
  const full = read('llms-full.txt');
  assert.ok(full.includes('Privacy contact: ' + supportAddress));
  assert.ok(full.includes('or write to ' + supportAddress));
  assert.ok(!full.includes(retiredAddress));
});
