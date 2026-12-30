const crypto = require('crypto');

const PRODUCT_CATEGORIES = ['Hijabs', 'Voiles', 'Sandales', 'Soins visage'];
const MAX_IMAGE_BYTES = 3 * 1024 * 1024;
const IMAGE_TYPES = {
  'image/jpeg': { extension: 'jpg', signature: (buffer) => buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff },
  'image/png': { extension: 'png', signature: (buffer) => buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) },
  'image/webp': { extension: 'webp', signature: (buffer) => buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP' },
};

function response(statusCode, body) {
  return {
    statusCode,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
    },
    body: JSON.stringify(body),
  };
}

function verifyAdmin(context) {
  const user = context && context.clientContext && context.clientContext.user;
  if (!user || !user.email) {
    return { statusCode: 401, error: 'Connecte-toi avec ton compte administrateur.' };
  }
  const configuredEmails = (process.env.ADMIN_EMAILS || '')
    .split(',')
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
  if (!configuredEmails.length) {
    return { statusCode: 503, error: 'L’administration doit être configurée dans les variables Netlify.' };
  }
  if (!configuredEmails.includes(String(user.email).toLowerCase())) {
    return { statusCode: 403, error: 'Ce compte n’est pas autorisé à administrer la boutique.' };
  }
  if (!process.env.GITHUB_TOKEN || !process.env.GITHUB_REPOSITORY) {
    return { statusCode: 503, error: 'La connexion sécurisée à GitHub n’est pas encore configurée dans Netlify.' };
  }
  return null;
}

function repositoryConfig() {
  const repository = process.env.GITHUB_REPOSITORY;
  const branch = process.env.GITHUB_BRANCH || 'main';
  if (!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repository)
    || !/^[A-Za-z0-9._-]+$/.test(branch)) {
    throw new Error('La configuration du dépôt GitHub est invalide.');
  }
  return { repository, branch };
}

async function githubRequest(path, options = {}) {
  const responseFromGitHub = await fetch(`https://api.github.com${path}`, {
    ...options,
    headers: {
      accept: 'application/vnd.github+json',
      authorization: `Bearer ${process.env.GITHUB_TOKEN}`,
      'x-github-api-version': '2022-11-28',
      'user-agent': 'Najma-Shop-Admin',
      ...(options.headers || {}),
    },
  });
  const text = await responseFromGitHub.text();
  let result;
  try {
    result = text ? JSON.parse(text) : {};
  } catch {
    result = {};
  }
  if (!responseFromGitHub.ok) {
    const status = responseFromGitHub.status;
    if (status === 401 || status === 403) {
      throw new Error('GitHub a refusé l’accès. Vérifie le jeton et ses droits sur le dépôt.');
    }
    if (status === 404) throw new Error('Le dépôt, la branche ou un fichier de la boutique est introuvable.');
    if (status === 409 || status === 422) {
      throw new Error('Le dépôt a changé pendant l’enregistrement. Recharge les données puis réessaie.');
    }
    throw new Error(`GitHub a répondu avec le code HTTP ${status}.`);
  }
  return result;
}

function readGitHubJsonFile(file) {
  if (!file || typeof file.content !== 'string' || file.encoding !== 'base64') {
    throw new Error('Un fichier de données du dépôt a un format inattendu.');
  }
  try {
    return JSON.parse(Buffer.from(file.content, 'base64').toString('utf8'));
  } catch {
    throw new Error('Un fichier de données du dépôt contient un JSON invalide.');
  }
}

function text(value, field, maxLength, required = false) {
  if (typeof value !== 'string') {
    if (required) throw new Error(`Renseigne le champ « ${field} ».`);
    return '';
  }
  const result = value.trim();
  if ((required && !result) || result.length > maxLength) {
    throw new Error(`Vérifie le champ « ${field} » (maximum ${maxLength} caractères).`);
  }
  return result;
}

function normalizeProducts(input, imageProductId = '') {
  if (!input || !Array.isArray(input.products) || input.products.length > 500) {
    throw new Error('Le catalogue doit contenir une liste valide de 500 produits maximum.');
  }
  const ids = new Set();
  const products = input.products.map((product, index) => {
    if (!product || typeof product !== 'object' || Array.isArray(product)) {
      throw new Error(`La fiche produit numéro ${index + 1} est invalide.`);
    }
    const id = text(product.id, 'référence', 80, true);
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id) || ids.has(id)) {
      throw new Error(`La référence « ${id} » est invalide ou utilisée deux fois.`);
    }
    ids.add(id);
    const name = text(product.name, 'nom', 120, true);
    const category = text(product.category, 'catégorie', 40, true);
    const image = text(product.image, 'photo', 500);
    if (!PRODUCT_CATEGORIES.includes(category)) {
      throw new Error(`Choisis une catégorie valide pour « ${name} ».`);
    }
    if ((!image && id !== imageProductId)
      || (image && (!image.startsWith('/assets/img/') || image.includes('..')))) {
      throw new Error(`La photo de « ${name} » doit être dans le dossier d’images de la boutique.`);
    }
    if (product.price !== null && (!Number.isInteger(product.price) || product.price < 0)) {
      throw new Error(`Le prix de « ${name} » doit être un montant entier positif ou « sur demande ».`);
    }
    if (typeof product.available !== 'boolean') {
      throw new Error(`Indique si « ${name} » est disponible ou en rupture.`);
    }
    return {
      id,
      name,
      category,
      price: product.price,
      ...(product.pricePrefix ? { pricePrefix: text(product.pricePrefix, 'préfixe du prix', 40) } : {}),
      tag: text(product.tag, 'étiquette', 60) || 'À découvrir',
      image,
      desc: text(product.desc, 'description', 2000),
      available: product.available,
    };
  });
  return { products };
}

function normalizeSettings(settings) {
  if (!settings || typeof settings !== 'object' || Array.isArray(settings)) {
    throw new Error('Les paramètres de la boutique sont invalides.');
  }
  const whatsappNumber = String(settings.whatsappNumber || '').replace(/\D/g, '');
  if (whatsappNumber.length < 8 || whatsappNumber.length > 15) {
    throw new Error('Le numéro WhatsApp doit contenir entre 8 et 15 chiffres avec indicatif.');
  }
  if (!Number.isInteger(settings.freeDeliveryThreshold) || settings.freeDeliveryThreshold < 0) {
    throw new Error('Le seuil de livraison offerte doit être un montant entier positif.');
  }
  if (!Array.isArray(settings.deliveryZones) || settings.deliveryZones.length === 0 || settings.deliveryZones.length > 100) {
    throw new Error('Ajoute entre 1 et 100 zones de livraison.');
  }
  const ids = new Set();
  const deliveryZones = settings.deliveryZones.map((zone, index) => {
    if (!zone || typeof zone !== 'object' || Array.isArray(zone)) {
      throw new Error(`La zone de livraison numéro ${index + 1} est invalide.`);
    }
    const id = text(zone.id, 'référence de zone', 80, true);
    const name = text(zone.name, 'nom de zone', 120, true);
    const delay = text(zone.delay, 'délai de livraison', 100, true);
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id) || ids.has(id)
      || !Number.isInteger(zone.price) || zone.price < 0 || typeof zone.freeEligible !== 'boolean') {
      throw new Error(`Vérifie la référence, le tarif et l’éligibilité de la zone « ${name} ».`);
    }
    ids.add(id);
    return { id, name, price: zone.price, delay, freeEligible: zone.freeEligible };
  });
  return { whatsappNumber, freeDeliveryThreshold: settings.freeDeliveryThreshold, deliveryZones };
}

function validateImageUpload(upload, products) {
  if (!upload) return null;
  if (!upload || typeof upload !== 'object' || typeof upload.contentBase64 !== 'string') {
    throw new Error('Le fichier image envoyé est invalide.');
  }
  const mediaType = IMAGE_TYPES[upload.mediaType];
  if (!mediaType) throw new Error('Choisis une image JPEG, PNG ou WebP.');
  const productId = text(upload.productId, 'produit de la photo', 80, true);
  const product = products.find((entry) => entry.id === productId);
  if (!product) throw new Error('Le produit associé à la photo est introuvable.');
  const buffer = Buffer.from(upload.contentBase64, 'base64');
  if (!buffer.length || buffer.length > MAX_IMAGE_BYTES || buffer.toString('base64') !== upload.contentBase64) {
    throw new Error('La photo doit peser au maximum 3 Mo.');
  }
  if (!mediaType.signature(buffer)) throw new Error('Le contenu du fichier ne correspond pas au format de la photo.');
  const slug = product.name.normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'produit';
  const path = `assets/img/products/${slug}-${Date.now()}-${crypto.randomBytes(3).toString('hex')}.${mediaType.extension}`;
  product.image = `/${path}`;
  return { path, contentBase64: upload.contentBase64 };
}

async function createBlob(repository, content, encoding) {
  return githubRequest(`/repos/${repository}/git/blobs`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ content, encoding }),
  });
}

async function publishData(repository, branch, products, settings, image) {
  const ref = await githubRequest(`/repos/${repository}/git/ref/heads/${encodeURIComponent(branch)}`);
  const parentCommit = await githubRequest(`/repos/${repository}/git/commits/${ref.object.sha}`);
  const entries = [];
  const productBlob = await createBlob(repository, JSON.stringify(products, null, 2) + '\n', 'utf-8');
  const settingsBlob = await createBlob(repository, JSON.stringify(settings, null, 2) + '\n', 'utf-8');
  entries.push(
    { path: 'data/products.json', mode: '100644', type: 'blob', sha: productBlob.sha },
    { path: 'data/settings.json', mode: '100644', type: 'blob', sha: settingsBlob.sha },
  );
  if (image) {
    const imageBlob = await createBlob(repository, image.contentBase64, 'base64');
    entries.push({ path: image.path, mode: '100644', type: 'blob', sha: imageBlob.sha });
  }
  const tree = await githubRequest(`/repos/${repository}/git/trees`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ base_tree: parentCommit.tree.sha, tree: entries }),
  });
  const commit = await githubRequest(`/repos/${repository}/git/commits`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      message: 'Mettre à jour la boutique depuis le tableau de bord Najma',
      tree: tree.sha,
      parents: [ref.object.sha],
    }),
  });
  await githubRequest(`/repos/${repository}/git/refs/heads/${encodeURIComponent(branch)}`, {
    method: 'PATCH',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ sha: commit.sha, force: false }),
  });
  return { commit: commit.sha, imagePath: image ? `/${image.path}` : null };
}

exports.handler = async (event, context) => {
  const authorizationError = verifyAdmin(context);
  if (authorizationError) return response(authorizationError.statusCode, { error: authorizationError.error });
  if (event.httpMethod !== 'GET' && event.httpMethod !== 'POST') {
    return response(405, { error: 'Cette méthode n’est pas autorisée.' });
  }
  if (event.httpMethod === 'POST' && typeof event.body === 'string' && event.body.length > 5_000_000) {
    return response(413, { error: 'La requête est trop volumineuse. Réduis la taille de la photo.' });
  }

  try {
    const { repository, branch } = repositoryConfig();
    if (event.httpMethod === 'GET') {
      const [productFile, settingsFile] = await Promise.all([
        githubRequest(`/repos/${repository}/contents/data/products.json?ref=${encodeURIComponent(branch)}`),
        githubRequest(`/repos/${repository}/contents/data/settings.json?ref=${encodeURIComponent(branch)}`),
      ]);
      const products = normalizeProducts(readGitHubJsonFile(productFile));
      const settings = normalizeSettings(readGitHubJsonFile(settingsFile));
      return response(200, {
        products: products.products,
        settings,
      });
    }

    let payload;
    try {
      const body = event.isBase64Encoded ? Buffer.from(event.body || '', 'base64').toString('utf8') : event.body || '';
      payload = JSON.parse(body);
    } catch {
      return response(400, { error: 'Le formulaire reçu n’est pas un JSON valide.' });
    }
    const productData = normalizeProducts({ products: payload.products }, payload.imageUpload?.productId || '');
    const settings = normalizeSettings(payload.settings);
    const image = validateImageUpload(payload.imageUpload, productData.products);
    const published = await publishData(repository, branch, productData, settings, image);
    return response(200, {
      message: 'Les données sont enregistrées dans GitHub. Netlify démarre le déploiement.',
      ...published,
      products: productData.products,
      settings,
    });
  } catch (error) {
    console.error('Échec de l’administration Najma Shop :', error.message);
    return response(500, { error: error.message || 'Impossible d’enregistrer les changements.' });
  }
};
