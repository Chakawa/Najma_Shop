const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

const appScript = fs.readFileSync(path.join(__dirname, '../assets/app.js'), 'utf8');

function getRedirect(hash) {
  let destination = '';
  const location = {
    hash,
    replace(url) {
      destination = url;
    },
  };
  vm.runInNewContext(appScript, {
    window: { location },
    location,
    document: { addEventListener() {} },
  });
  return destination;
}

test('redirects Netlify recovery tokens from the home page to the identity widget', () => {
  assert.equal(
    getRedirect('#recovery_token=secret-token&type=recovery'),
    '/admin/#recovery_token=secret-token&type=recovery',
  );
  assert.equal(
    getRedirect('#/recovery_token=secret-token&type=recovery'),
    '/admin/#/recovery_token=secret-token&type=recovery',
  );
});

test('does not redirect regular home page fragments', () => {
  assert.equal(getRedirect('#collection'), '');
  assert.equal(getRedirect(''), '');
});
