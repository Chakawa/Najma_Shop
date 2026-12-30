(() => {
  const loginPanel = document.getElementById('login-panel');
  const dashboard = document.getElementById('dashboard');
  const loginStatus = document.getElementById('login-status');
  const productGrid = document.getElementById('product-grid');
  const emptyProducts = document.getElementById('empty-products');
  const migrationNotice = document.getElementById('migration-notice');
  const migrationWarningList = document.getElementById('migration-warning-list');
  const productDialog = document.getElementById('product-dialog');
  const guideDialog = document.getElementById('guide-dialog');
  const productForm = document.getElementById('product-form');
  const zoneList = document.getElementById('zone-list');
  const toast = document.getElementById('admin-toast');
  let identityUser = null;
  let activeEmail = '';
  let storeData = null;
  let loadingEmail = '';
  let toastTimer;

  const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[character]);
  const formatPrice = (value) => `${new Intl.NumberFormat('fr-FR').format(value)} F`;
  const slugify = (value) => value.normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'produit';

  function showToast(message, isError = false) {
    window.clearTimeout(toastTimer);
    toast.textContent = message;
    toast.classList.toggle('is-error', isError);
    toast.classList.add('is-visible');
    toastTimer = window.setTimeout(() => toast.classList.remove('is-visible'), 6000);
  }

  async function requestDashboard(method = 'GET', payload) {
    if (!identityUser) throw new Error('Connecte-toi pour modifier la boutique.');
    const token = await identityUser.jwt();
    const response = await fetch('/.netlify/functions/admin-data', {
      method,
      headers: {
        authorization: `Bearer ${token}`,
        ...(payload ? { 'content-type': 'application/json' } : {}),
      },
      ...(payload ? { body: JSON.stringify(payload) } : {}),
    });
    let result;
    try {
      result = await response.json();
    } catch {
      throw new Error('Le serveur d’administration a renvoyé une réponse illisible.');
    }
    if (!response.ok) throw new Error(result.error || `Erreur serveur (${response.status}).`);
    return result;
  }

  function showLogin(message = 'Connecte-toi avec le compte administrateur autorisé.', canLogout = false) {
    loginPanel.hidden = false;
    dashboard.hidden = true;
    loginStatus.textContent = message;
    document.getElementById('login-logout-button').hidden = !canLogout;
  }

  async function enterDashboard(user) {
    const email = user.email || '';
    const accountKey = email || 'identity-user';
    if (!dashboard.hidden && activeEmail === accountKey && storeData) return;
    if (loadingEmail && loadingEmail === accountKey) return;
    loadingEmail = accountKey;
    identityUser = user;
    loginStatus.textContent = 'Chargement sécurisé des données…';
    try {
      storeData = await requestDashboard();
      loginPanel.hidden = true;
      dashboard.hidden = false;
      const account = email || 'Compte Najma Shop';
      activeEmail = accountKey;
      document.getElementById('admin-email').textContent = account;
      document.getElementById('admin-name').textContent = account.split('@')[0] || 'Najma';
      renderDashboard();
      showToast('Données chargées depuis GitHub.');
      if (localStorage.getItem('najmaAdminGuideSeen') !== 'true') {
        window.setTimeout(() => guideDialog.showModal(), 0);
      }
    } catch (error) {
      identityUser = null;
      activeEmail = '';
      showLogin(error.message, true);
    } finally {
      loadingEmail = '';
    }
  }

  function renderDashboard() {
    renderProducts();
    renderSettings();
    const warnings = storeData.migrationWarnings || [];
    migrationNotice.hidden = warnings.length === 0;
    migrationWarningList.replaceChildren(...warnings.map((warning) => {
      const item = document.createElement('li');
      item.textContent = warning;
      return item;
    }));
    document.getElementById('stat-products').textContent = storeData.products.length;
    document.getElementById('stat-available').textContent = storeData.products.filter((product) => product.available).length;
    document.getElementById('stat-unavailable').textContent = storeData.products.filter((product) => !product.available).length;
  }

  function productCard(product) {
    const name = escapeHtml(product.name);
    const image = escapeHtml(product.image);
    const category = escapeHtml(product.category);
    const price = product.price === null
      ? 'Prix sur demande'
      : `${escapeHtml(product.pricePrefix ? `${product.pricePrefix} ` : '')}${escapeHtml(formatPrice(product.price))}`;
    return `
      <article class="product-card">
        <div class="product-image-wrap">
          <img src="${image}" alt="${name}" loading="lazy">
          <span class="stock-badge${product.available ? '' : ' is-out'}">${product.available ? 'Disponible' : 'Rupture de stock'}</span>
        </div>
        <div class="product-card-body">
          <div class="product-card-top"><div><h3>${name}</h3><p class="product-category">${category}</p></div></div>
          <p class="product-price">${price}</p>
          <div class="product-card-actions">
            <button type="button" data-action="edit" data-id="${escapeHtml(product.id)}">Modifier</button>
            <button type="button" data-action="stock" data-id="${escapeHtml(product.id)}">${product.available ? 'Mettre en rupture' : 'Remettre en stock'}</button>
            <button class="danger-action" type="button" data-action="delete" data-id="${escapeHtml(product.id)}" aria-label="Supprimer ${name}">×</button>
          </div>
        </div>
      </article>`;
  }

  function renderProducts() {
    const query = document.getElementById('product-search').value.trim().toLocaleLowerCase('fr');
    const filter = document.getElementById('product-filter').value;
    const products = storeData.products.filter((product) => {
      const matchesSearch = `${product.name} ${product.category} ${product.tag}`.toLocaleLowerCase('fr').includes(query);
      const matchesFilter = filter === 'all'
        || (filter === 'unavailable' ? !product.available : product.category === filter);
      return matchesSearch && matchesFilter;
    });
    productGrid.innerHTML = products.map(productCard).join('');
    emptyProducts.hidden = products.length > 0;
    productGrid.querySelectorAll('.product-image-wrap img').forEach((image) => {
      image.addEventListener('error', () => {
        const container = image.parentElement;
        if (!container) return;
        image.remove();
        const fallback = document.createElement('span');
        fallback.className = 'product-image-fallback';
        fallback.setAttribute('aria-hidden', 'true');
        fallback.textContent = '✧';
        container.prepend(fallback);
      }, { once: true });
    });
  }

  function renderSettings() {
    document.getElementById('settings-whatsapp').value = storeData.settings.whatsappNumber;
    document.getElementById('settings-threshold').value = storeData.settings.freeDeliveryThreshold;
    zoneList.innerHTML = storeData.settings.deliveryZones.map(zoneRow).join('');
  }

  function zoneRow(zone = {}) {
    return `
      <div class="zone-row">
        <label class="field-label">Référence<input class="zone-id" maxlength="80" value="${escapeHtml(zone.id || '')}" placeholder="cocody" required></label>
        <label class="field-label">Nom de la zone<input class="zone-name" maxlength="120" value="${escapeHtml(zone.name || '')}" placeholder="Abidjan – Cocody" required></label>
        <label class="field-label">Tarif (FCFA)<input class="zone-price" type="number" min="0" step="1" value="${zone.price ?? ''}" required></label>
        <label class="field-label">Délai<input class="zone-delay" maxlength="100" value="${escapeHtml(zone.delay || '')}" placeholder="24 h" required></label>
        <label class="zone-free"><input class="zone-free-eligible" type="checkbox"${zone.freeEligible === false ? '' : ' checked'}> Gratuité possible</label>
        <button class="zone-remove" type="button" data-remove-zone aria-label="Supprimer cette zone">×</button>
      </div>`;
  }

  function makeUniqueId(name, currentId = '') {
    const baseId = slugify(name);
    let id = baseId;
    let suffix = 2;
    while (storeData.products.some((product) => product.id === id && product.id !== currentId)) {
      id = `${baseId}-${suffix}`;
      suffix += 1;
    }
    return id;
  }

  function openProductDialog(product) {
    productForm.reset();
    document.getElementById('product-id').value = product?.id || '';
    document.getElementById('product-name').value = product?.name || '';
    document.getElementById('product-category').value = product?.category || 'Hijabs';
    document.getElementById('product-price').value = product?.price ?? '';
    document.getElementById('product-prefix').value = product?.pricePrefix || '';
    document.getElementById('product-tag').value = product?.tag || '';
    document.getElementById('product-description').value = product?.desc || '';
    document.getElementById('product-available').checked = product ? product.available : true;
    const preview = document.getElementById('image-preview');
    const previewImage = document.getElementById('image-preview-img');
    const previewName = document.getElementById('image-preview-name');
    if (product?.image) {
      previewImage.src = product.image;
      previewName.textContent = 'Photo actuelle — sélectionne une nouvelle image pour la remplacer.';
      preview.hidden = false;
    } else {
      previewImage.removeAttribute('src');
      preview.hidden = true;
    }
    document.getElementById('product-dialog-title').textContent = product ? 'Modifier le produit' : 'Ajouter un produit';
    productDialog.showModal();
    document.getElementById('product-name').focus();
  }

  function fileToBase64(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.addEventListener('load', () => {
        const result = String(reader.result || '');
        resolve(result.slice(result.indexOf(',') + 1));
      }, { once: true });
      reader.addEventListener('error', () => reject(new Error('Impossible de lire la photo sélectionnée.')), { once: true });
      reader.readAsDataURL(file);
    });
  }

  async function publishChanges(products, settings, imageUpload = null) {
    const result = await requestDashboard('POST', { products, settings, imageUpload });
    storeData = { products: result.products, settings: result.settings, migrationWarnings: [] };
    renderDashboard();
    showToast(`${result.message}${result.commit ? ` Référence : ${result.commit.slice(0, 7)}.` : ''}`);
    return result;
  }

  function setBusy(button, busy, label) {
    button.disabled = busy;
    if (busy) {
      button.dataset.originalText = button.textContent;
      button.textContent = label;
    } else if (button.dataset.originalText) {
      button.textContent = button.dataset.originalText;
      delete button.dataset.originalText;
    }
  }

  document.getElementById('login-button').addEventListener('click', () => {
    if (!window.netlifyIdentity) {
      showLogin('La connexion Netlify Identity n’est pas chargée. Vérifie le déploiement et la configuration Identity.');
      return;
    }
    window.netlifyIdentity.open('login');
  });

  document.getElementById('login-logout-button').addEventListener('click', () => {
    window.netlifyIdentity?.logout();
  });

  document.getElementById('logout-button').addEventListener('click', () => {
    window.netlifyIdentity?.logout();
  });
  document.getElementById('dashboard-guide-button').addEventListener('click', () => guideDialog.showModal());
  const closeGuide = () => {
    localStorage.setItem('najmaAdminGuideSeen', 'true');
    guideDialog.close();
  };
  document.getElementById('close-guide').addEventListener('click', closeGuide);
  document.getElementById('guide-done').addEventListener('click', closeGuide);

  document.getElementById('add-product-button').addEventListener('click', () => openProductDialog(null));
  document.getElementById('close-product-dialog').addEventListener('click', () => productDialog.close());
  document.getElementById('cancel-product').addEventListener('click', () => productDialog.close());
  document.getElementById('product-search').addEventListener('input', renderProducts);
  document.getElementById('product-filter').addEventListener('change', renderProducts);
  document.getElementById('product-image').addEventListener('change', (event) => {
    const file = event.currentTarget.files[0];
    if (!file) return;
    const preview = document.getElementById('image-preview');
    document.getElementById('image-preview-img').src = URL.createObjectURL(file);
    document.getElementById('image-preview-name').textContent = file.name;
    preview.hidden = false;
  });

  productGrid.addEventListener('click', async (event) => {
    const button = event.target.closest('button[data-action]');
    if (!button) return;
    const product = storeData.products.find((entry) => entry.id === button.dataset.id);
    if (!product) return;
    if (button.dataset.action === 'edit') {
      openProductDialog(product);
      return;
    }
    if (button.dataset.action === 'delete') {
      if (!window.confirm(`Supprimer « ${product.name} » du catalogue ? Cette action sera publiée sur le site.`)) return;
      const nextProducts = storeData.products.filter((entry) => entry.id !== product.id);
      setBusy(button, true, 'Suppression…');
      try {
        await publishChanges(nextProducts, storeData.settings);
      } catch (error) {
        showToast(error.message, true);
        setBusy(button, false);
      }
      return;
    }
    if (button.dataset.action === 'stock') {
      const nextProducts = storeData.products.map((entry) => (
        entry.id === product.id ? { ...entry, available: !entry.available } : entry
      ));
      setBusy(button, true, 'Mise à jour…');
      try {
        await publishChanges(nextProducts, storeData.settings);
      } catch (error) {
        showToast(error.message, true);
        setBusy(button, false);
      }
    }
  });

  productForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const saveButton = document.getElementById('save-product');
    const name = document.getElementById('product-name').value.trim();
    if (!name) {
      showToast('Renseigne le nom du produit.', true);
      return;
    }
    const existingId = document.getElementById('product-id').value;
    const id = existingId || makeUniqueId(name);
    const file = document.getElementById('product-image').files[0];
    const existingProduct = storeData.products.find((product) => product.id === existingId);
    if (file && (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 3 * 1024 * 1024)) {
      showToast('Choisis une image JPEG, PNG ou WebP de 3 Mo maximum.', true);
      return;
    }
    if (!file && !existingProduct?.image) {
      showToast('Ajoute une photo pour ce nouveau produit.', true);
      return;
    }
    const priceInput = document.getElementById('product-price').value.trim();
    const price = priceInput === '' ? null : Number(priceInput);
    if (price !== null && (!Number.isInteger(price) || price < 0)) {
      showToast('Le prix doit être un nombre entier positif ou vide.', true);
      return;
    }
    const product = {
      id,
      name,
      category: document.getElementById('product-category').value,
      price,
      pricePrefix: document.getElementById('product-prefix').value.trim(),
      tag: document.getElementById('product-tag').value.trim() || 'À découvrir',
      image: existingProduct?.image || '',
      desc: document.getElementById('product-description').value.trim(),
      available: document.getElementById('product-available').checked,
    };
    const nextProducts = existingId
      ? storeData.products.map((entry) => entry.id === existingId ? product : entry)
      : [...storeData.products, product];
    let imageUpload = null;
    if (file) {
      setBusy(saveButton, true, 'Préparation de la photo…');
      try {
        imageUpload = { productId: id, mediaType: file.type, contentBase64: await fileToBase64(file) };
      } catch (error) {
        showToast(error.message, true);
        setBusy(saveButton, false);
        return;
      }
    }
    setBusy(saveButton, true, 'Enregistrement…');
    try {
      const result = await publishChanges(nextProducts, storeData.settings, imageUpload);
      if (result.imagePath) product.image = result.imagePath;
      productDialog.close();
    } catch (error) {
      showToast(error.message, true);
    } finally {
      setBusy(saveButton, false);
    }
  });

  document.getElementById('add-zone-button').addEventListener('click', () => {
    zoneList.insertAdjacentHTML('beforeend', zoneRow({
      id: `nouvelle-zone-${Date.now()}`,
      name: '',
      price: 0,
      delay: '',
      freeEligible: true,
    }));
    zoneList.lastElementChild.querySelector('.zone-name').focus();
  });

  zoneList.addEventListener('click', (event) => {
    const removeButton = event.target.closest('[data-remove-zone]');
    if (removeButton) removeButton.closest('.zone-row').remove();
  });

  document.getElementById('settings-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    const button = event.currentTarget.querySelector('button[type="submit"]');
    const settings = {
      whatsappNumber: document.getElementById('settings-whatsapp').value.trim(),
      freeDeliveryThreshold: Number(document.getElementById('settings-threshold').value),
      deliveryZones: [...zoneList.querySelectorAll('.zone-row')].map((row) => ({
        id: slugify(row.querySelector('.zone-id').value),
        name: row.querySelector('.zone-name').value.trim(),
        price: Number(row.querySelector('.zone-price').value),
        delay: row.querySelector('.zone-delay').value.trim(),
        freeEligible: row.querySelector('.zone-free-eligible').checked,
      })),
    };
    if (!settings.deliveryZones.length) {
      showToast('Garde au moins une zone de livraison.', true);
      return;
    }
    setBusy(button, true, 'Enregistrement…');
    try {
      await publishChanges(storeData.products, settings);
    } catch (error) {
      showToast(error.message, true);
    } finally {
      setBusy(button, false);
    }
  });

  document.querySelectorAll('.dashboard-tab').forEach((button) => {
    button.addEventListener('click', () => {
      const isProducts = button.dataset.tab === 'products';
      document.querySelectorAll('.dashboard-tab').forEach((tab) => tab.classList.toggle('is-active', tab === button));
      document.getElementById('products-panel').hidden = !isProducts;
      document.getElementById('settings-panel').hidden = isProducts;
    });
  });

  const identity = window.netlifyIdentity;
  if (!identity) {
    showLogin('Le service de connexion Netlify Identity n’est pas disponible. Vérifie que le site est bien déployé sur Netlify.');
    return;
  }
  identity.on('init', (user) => {
    if (user) enterDashboard(user);
    else showLogin();
  });
  identity.on('login', (user) => {
    identity.close();
    enterDashboard(user);
  });
  identity.on('logout', () => {
    identityUser = null;
    activeEmail = '';
    storeData = null;
    showLogin('Tu es déconnecté de l’administration.');
  });
  identity.init({ logo: false });
})();
