const test = require('node:test');
const assert = require('node:assert/strict');
const { handler } = require('../netlify/functions/admin-data.js');

const products = {
  products: [{
    id: 'hijab-test',
    name: 'Hijab test',
    category: 'Hijabs',
    price: 2500,
    tag: 'Nouveau',
    image: '/assets/img/test.jpg',
    desc: '',
    available: true,
  }],
};
const settings = {
  whatsappNumber: '2250759387700',
  freeDeliveryThreshold: 25000,
  deliveryZones: [{
    id: 'cocody',
    name: 'Abidjan – Cocody',
    price: 1000,
    delay: 'Le jour même',
    freeEligible: true,
  }],
};
const adminContext = { clientContext: { user: { email: 'admin@example.com' } } };

function jsonResponse(value, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    text: async () => JSON.stringify(value),
  };
}

function mockGitHub(t, mockOptions = {}) {
  const originalFetch = global.fetch;
  const originalEnvironment = {
    ADMIN_EMAILS: process.env.ADMIN_EMAILS,
    GITHUB_TOKEN: process.env.GITHUB_TOKEN,
    GITHUB_REPOSITORY: process.env.GITHUB_REPOSITORY,
    GITHUB_BRANCH: process.env.GITHUB_BRANCH,
  };
  process.env.ADMIN_EMAILS = 'admin@example.com';
  process.env.GITHUB_TOKEN = 'test-token';
  process.env.GITHUB_REPOSITORY = 'Chakawa/Najma_Shop';
  process.env.GITHUB_BRANCH = 'main';
  const requests = [];
  global.fetch = async (url, options = {}) => {
    const parsedUrl = new URL(url);
    requests.push({ path: parsedUrl.pathname, method: options.method || 'GET', body: options.body });
    if (mockOptions.forbiddenPath && parsedUrl.pathname.endsWith(mockOptions.forbiddenPath)) {
      return jsonResponse({ message: 'Resource not accessible by personal access token' }, 403);
    }
    if (parsedUrl.pathname.endsWith('/contents/najma-shop/data/products.json')) {
      return jsonResponse({
        encoding: 'base64',
        content: Buffer.from(JSON.stringify(mockOptions.catalogue || products)).toString('base64'),
      });
    }
    if (parsedUrl.pathname.endsWith('/contents/najma-shop/data/settings.json')) {
      if (mockOptions.settingsStatus) return jsonResponse({}, mockOptions.settingsStatus);
      return jsonResponse({
        encoding: 'base64',
        content: Buffer.from(JSON.stringify(settings)).toString('base64'),
      });
    }
    if (parsedUrl.pathname.endsWith('/git/ref/heads/main')) {
      return jsonResponse({ object: { sha: 'parent-commit' } });
    }
    if (parsedUrl.pathname.endsWith('/git/commits/parent-commit')) {
      return jsonResponse({ tree: { sha: 'parent-tree' } });
    }
    if (parsedUrl.pathname.endsWith('/git/blobs')) {
      return jsonResponse({ sha: `blob-${requests.length}` });
    }
    if (parsedUrl.pathname.endsWith('/git/trees')) return jsonResponse({ sha: 'new-tree' });
    if (parsedUrl.pathname.endsWith('/git/commits')) return jsonResponse({ sha: 'new-commit' });
    if (parsedUrl.pathname.endsWith('/git/refs/heads/main') && options.method === 'PATCH') {
      return jsonResponse({ object: { sha: 'new-commit' } });
    }
    throw new Error(`Unexpected mocked GitHub request: ${options.method || 'GET'} ${parsedUrl.pathname}`);
  };
  t.after(() => {
    global.fetch = originalFetch;
    Object.entries(originalEnvironment).forEach(([key, value]) => {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    });
  });
  return requests;
}

test('requires an authenticated identity before reading the catalogue', async () => {
  const result = await handler({ httpMethod: 'GET' }, {});
  assert.equal(result.statusCode, 401);
});

test('loads GitHub catalogue and settings only for an allowlisted email', async (t) => {
  const requests = mockGitHub(t);
  const result = await handler({ httpMethod: 'GET' }, adminContext);
  const payload = JSON.parse(result.body);
  assert.equal(result.statusCode, 200);
  assert.equal(payload.products[0].category, 'Hijabs');
  assert.equal(payload.settings.deliveryZones[0].id, 'cocody');
  assert.equal(requests.length, 2);
  assert.ok(requests.some((request) => request.path.endsWith('/contents/najma-shop/data/products.json')));

  const denied = await handler({ httpMethod: 'GET' }, { clientContext: { user: { email: 'other@example.com' } } });
  assert.equal(denied.statusCode, 403);
  assert.equal(requests.length, 2);
});

test('loads legacy products with unique IDs and flags missing settings for migration', async (t) => {
  const legacyCatalogue = {
    products: [
      { name: 'Hijab Rouge', category: 'Hijabs', price: 8000, image: '/assets/img/products/hijab_rouge.jpg', available: true },
      { id: 'hijab-rouge', name: 'Hijab Rouge', category: 'Hijabs', price: 8000, image: '/assets/img/products/hijab_rouge.jpg', available: true },
      { name: 'Hijab Rouge', category: 'Hijabs', price: 8000, image: '/assets/img/products/hijab_rouge.jpg', available: true },
    ],
  };
  mockGitHub(t, { catalogue: legacyCatalogue, settingsStatus: 404 });
  const result = await handler({ httpMethod: 'GET' }, adminContext);
  const payload = JSON.parse(result.body);
  assert.equal(result.statusCode, 200);
  assert.deepEqual(payload.products.map((product) => product.id), [
    'hijab-rouge-2',
    'hijab-rouge',
    'hijab-rouge-3',
  ]);
  assert.equal(payload.settings.whatsappNumber, '2250759387700');
  assert.equal(payload.settings.deliveryZones.length, 9);
  assert.equal(payload.migrationWarnings.length, 2);
  assert.match(payload.migrationWarnings[0], /settings\.json/);
});

test('publishes the product and settings in one GitHub branch update', async (t) => {
  const requests = mockGitHub(t);
  const result = await handler({
    httpMethod: 'POST',
    body: JSON.stringify({ products: products.products, settings, imageUpload: null }),
  }, adminContext);
  const payload = JSON.parse(result.body);
  assert.equal(result.statusCode, 200);
  assert.equal(payload.commit, 'new-commit');
  assert.equal(requests.filter((request) => request.path.endsWith('/git/blobs')).length, 2);
  assert.ok(requests.some((request) => request.path.endsWith('/git/refs/heads/main') && request.method === 'PATCH'));
  const tree = JSON.parse(requests.find((request) => request.path.endsWith('/git/trees')).body);
  assert.deepEqual(tree.tree.map((entry) => entry.path), [
    'najma-shop/data/products.json',
    'najma-shop/data/settings.json',
  ]);
});

test('explains when GitHub blocks writes because the token lacks repository permission', async (t) => {
  mockGitHub(t, { forbiddenPath: '/git/blobs' });
  const result = await handler({
    httpMethod: 'POST',
    body: JSON.stringify({ products: products.products, settings, imageUpload: null }),
  }, adminContext);
  assert.equal(result.statusCode, 500);
  assert.match(JSON.parse(result.body).error, /Contents: Read and write/);
});

test('stores an uploaded product image in the same commit', async (t) => {
  const requests = mockGitHub(t);
  const imageBase64 = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]).toString('base64');
  const newProduct = { ...products.products[0], image: '' };
  const result = await handler({
    httpMethod: 'POST',
    body: JSON.stringify({
      products: [newProduct],
      settings,
      imageUpload: { productId: newProduct.id, mediaType: 'image/png', contentBase64: imageBase64 },
    }),
  }, adminContext);
  const payload = JSON.parse(result.body);
  assert.equal(result.statusCode, 200);
  assert.match(payload.imagePath, /^\/assets\/img\/products\/hijab-test-/);
  assert.equal(payload.products[0].image, payload.imagePath);
  assert.equal(requests.filter((request) => request.path.endsWith('/git/blobs')).length, 3);
  const tree = JSON.parse(requests.find((request) => request.path.endsWith('/git/trees')).body);
  assert.ok(tree.tree.some((entry) => entry.path.startsWith('najma-shop/assets/img/products/hijab-test-')));
});
