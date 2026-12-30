const WA = '2250759387700';
const FREE_DELIVERY_THRESHOLD = 25000;
const image = (name) => `assets/img/${encodeURIComponent(name)}`;
const CART_ICON = '<svg class="cart-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 4h2l2.2 10.1a2 2 0 0 0 2 1.6h8.2a2 2 0 0 0 1.9-1.4L21 8H6"/><path d="m9 8 2 4m5-4-2 4"/><circle cx="10" cy="20" r="1.2"/><circle cx="18" cy="20" r="1.2"/></svg>';
let entranceObserver;

const deliveryZones = [
  { id: 'cocody', name: 'Abidjan – Cocody', price: 1000, delay: 'Le jour même', freeEligible: true },
  { id: 'plateau', name: 'Abidjan – Plateau', price: 1000, delay: 'Le jour même', freeEligible: true },
  { id: 'marcory', name: 'Abidjan – Marcory / Treichville / Koumassi', price: 1000, delay: 'Le jour même', freeEligible: true },
  { id: 'yopougon', name: 'Abidjan – Yopougon', price: 1500, delay: 'Le jour même', freeEligible: true },
  { id: 'abobo', name: 'Abidjan – Abobo / Adjamé', price: 1500, delay: 'Le jour même', freeEligible: true },
  { id: 'port-bouet', name: 'Abidjan – Port-Bouët', price: 1500, delay: '24 h', freeEligible: true },
  { id: 'bingerville', name: 'Bingerville / Anyama', price: 2000, delay: '24 h', freeEligible: true },
  { id: 'interior', name: 'Intérieur du pays (expédition)', price: 3500, delay: '2 à 4 jours', freeEligible: false },
  { id: 'pickup', name: 'Retrait en boutique', price: 0, delay: 'Sur rendez-vous', freeEligible: true },
];

let products = [];

const money = (amount) => `${new Intl.NumberFormat('fr-FR').format(amount)} F`;
const deliveryMoney = (amount) => `${new Intl.NumberFormat('fr-FR').format(amount)} FCFA`;

function readCart() {
  return JSON.parse(localStorage.getItem('najmaCart') || '[]');
}

function saveCart(cart) {
  localStorage.setItem('najmaCart', JSON.stringify(cart));
  updateCount();
}

function updateCount() {
  const count = readCart()
    .filter((item) => products.some((product) => product.id === item.id && product.available))
    .reduce((total, item) => total + item.qty, 0);
  document.querySelectorAll('.count').forEach((element) => {
    element.textContent = count;
  });
}

function addCart(id, quantity = 1) {
  const product = products.find((entry) => entry.id === id);
  if (!product || !product.available || product.price === null) return;
  const cart = readCart();
  const item = cart.find((entry) => entry.id === id);
  if (item) item.qty += quantity;
  else cart.push({ id, qty: quantity });
  saveCart(cart);
  toast('Produit ajouté au panier');
}

function toast(message) {
  const element = document.getElementById('toast');
  if (!element) return;
  element.textContent = message;
  element.classList.add('show');
  window.setTimeout(() => element.classList.remove('show'), 2200);
}

function initializeFloatingAdvisor() {
  if (document.getElementById('najma-advisor-toggle')) return;

  const panel = document.createElement('section');
  panel.id = 'najma-advisor-panel';
  panel.className = 'najma-advisor-panel';
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-labelledby', 'najma-advisor-title');
  panel.hidden = true;
  panel.innerHTML = `
    <div class="advisor-header">
      <img class="advisor-avatar" src="${image('najma_img.jpeg')}" alt="">
      <div><strong id="najma-advisor-title">Najma</strong><span>Votre conseillère boutique</span></div>
      <button class="advisor-close" type="button" aria-label="Fermer la conversation">×</button>
    </div>
    <div class="advisor-body">
      <p class="advisor-message">Salam ! Je suis Najma ✨<br>Comment puis-je vous aider aujourd’hui ?</p>
      <p class="advisor-prompt">Choisissez un sujet :</p>
      <div class="advisor-actions">
        <a class="advisor-action" href="boutique.html">Découvrir la boutique <span aria-hidden="true">→</span></a>
        <a class="advisor-action" href="livraison.html">Livraison & tarifs <span aria-hidden="true">→</span></a>
        <a class="advisor-action advisor-action-primary" href="https://wa.me/${WA}?text=${encodeURIComponent('Salam Najma Shop, je souhaite parler à une conseillère.')}" target="_blank" rel="noopener">Parler sur WhatsApp <span aria-hidden="true">↗</span></a>
      </div>
      <p class="advisor-note">Une conseillère vous répond directement sur WhatsApp.</p>
    </div>`;

  const toggle = document.createElement('button');
  toggle.id = 'najma-advisor-toggle';
  toggle.className = 'najma-advisor-toggle';
  toggle.type = 'button';
  toggle.setAttribute('aria-controls', panel.id);
  toggle.setAttribute('aria-expanded', 'false');
  toggle.setAttribute('aria-label', 'Parler avec Najma, conseillère boutique');
  toggle.innerHTML = `
    <span class="advisor-launcher-avatar"><img src="${image('najma_img.jpeg')}" alt=""></span>
    <span class="advisor-launcher-label"><strong>Parler avec Najma</strong><small>Votre conseillère</small></span>
    <span class="advisor-launcher-spark" aria-hidden="true">✦</span>`;

  document.body.append(panel, toggle);
  const closeButton = panel.querySelector('.advisor-close');
  const setOpen = (isOpen) => {
    panel.hidden = !isOpen;
    toggle.setAttribute('aria-expanded', String(isOpen));
    if (isOpen) closeButton.focus();
    else toggle.focus();
  };
  toggle.addEventListener('click', () => setOpen(panel.hidden));
  closeButton.addEventListener('click', () => setOpen(false));
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !panel.hidden) setOpen(false);
  });
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[character]);
}

function productCard(product) {
  const id = escapeHtml(product.id);
  const name = escapeHtml(product.name);
  const action = !product.available
    ? '<span class="quick-add unavailable-action" aria-label="Produit en rupture de stock">Rupture de stock</span>'
    : product.price === null
      ? `<a class="quick-add" href="${whatsappProductLink(product)}" target="_blank" rel="noopener">Demander le prix</a>`
      : `<button class="quick-add" onclick="addCart('${id}')">+ Ajouter</button>`;
  return `
    <article class="product-card">
      <a href="produit.html?id=${encodeURIComponent(product.id)}" aria-label="Voir ${name}">
        <div class="product-photo">
          <img src="${escapeHtml(product.image)}" alt="${name}" loading="lazy">
          <span class="tag">${escapeHtml(product.available ? product.tag : 'Rupture de stock')}</span>
        </div>
      </a>
      <div class="product-info">
        <h3><a href="produit.html?id=${encodeURIComponent(product.id)}">${name}</a></h3>
        <p>${escapeHtml(product.category)}</p>
        <div class="product-bottom">
          <span class="price">${escapeHtml(product.priceLabel)}</span>
          ${action}
        </div>
      </div>
    </article>`;
}

function renderFeatured() {
  const element = document.getElementById('featured');
  const preferred = ['Voiles', 'Sandales', 'Hijabs', 'Soins visage']
    .map((category) => products.find((product) => product.category === category && product.available))
    .filter(Boolean);
  const featuredProducts = [...preferred, ...products.filter((product) => product.available)]
    .filter((product, index, list) => list.indexOf(product) === index)
    .slice(0, 4);
  if (element) element.innerHTML = featuredProducts.map(productCard).join('');
  observeEntranceAnimations();
}

function renderShop() {
  const element = document.getElementById('shop-products');
  if (!element) return;

  const params = new URLSearchParams(location.search);
  let category = params.get('cat') || 'Tous';
  if (category === 'Beauté') category = 'Soins visage';
  const search = document.getElementById('search-product')?.value.trim().toLocaleLowerCase('fr') || '';
  const sort = document.getElementById('sort-products')?.value || 'default';
  const filtered = products.filter((product) => (
    (category === 'Tous' || product.category === category)
    && `${product.name} ${product.category}`.toLocaleLowerCase('fr').includes(search)
  ));

  if (sort === 'price-asc') filtered.sort((first, second) => (first.price ?? Infinity) - (second.price ?? Infinity));
  if (sort === 'price-desc') filtered.sort((first, second) => (second.price ?? -Infinity) - (first.price ?? -Infinity));

  element.innerHTML = filtered.length
    ? filtered.map(productCard).join('')
    : '<p>Aucun produit ne correspond à votre recherche.</p>';
  document.querySelectorAll('.filter').forEach((button) => {
    button.classList.toggle('active', button.dataset.cat === category);
  });
  observeEntranceAnimations();
}

function renderProduct() {
  const element = document.getElementById('product-detail');
  if (!element) return;

  const productId = new URLSearchParams(location.search).get('id');
  const product = products.find((entry) => entry.id === productId) || products[0];
  if (!product) return;
  const name = escapeHtml(product.name);
  element.innerHTML = `
    <div><img class="product-main-img" src="${escapeHtml(product.image)}" alt="${name}"></div>
    <div class="product-detail">
      <span class="eyebrow">${escapeHtml(product.category)} · Najma Shop</span>
      <h1>${name}</h1>
      <div class="price">${escapeHtml(product.priceLabel)}</div>
      <p>${escapeHtml(product.desc)}</p>
      <p>Pour connaître les tailles, les coloris et les disponibilités, contactez-nous directement sur WhatsApp.</p>
      ${product.available && product.price !== null ? `
      <div class="quantity">
        <button onclick="changeQty(-1)" aria-label="Diminuer la quantité">−</button>
        <span id="qty">1</span>
        <button onclick="changeQty(1)" aria-label="Augmenter la quantité">+</button>
      </div>` : ''}
      ${!product.available
    ? '<p class="unavailable-message">Ce produit est actuellement en rupture de stock.</p>'
    : product.price === null
      ? ''
      : `<button class="btn btn-rose" onclick="addCart('${escapeHtml(product.id)}', Number(document.getElementById('qty').textContent))">Ajouter au panier</button>`}
      ${product.available ? `<a class="btn ${product.price === null ? 'btn-rose' : 'btn-light'}" href="${whatsappProductLink(product)}" target="_blank" rel="noopener">${product.price === null ? 'Demander le prix sur WhatsApp' : 'Commander sur WhatsApp'}</a>` : ''}
      <p>♡ Une sélection choisie avec soin · Livraison selon votre zone</p>
    </div>`;
  observeEntranceAnimations();
}

function changeQty(amount) {
  const element = document.getElementById('qty');
  element.textContent = Math.max(1, Number(element.textContent) + amount);
}

function deliveryCost(zone, subtotal) {
  return {
    fee: zone.freeEligible && subtotal >= FREE_DELIVERY_THRESHOLD ? 0 : zone.price,
    isFree: zone.freeEligible && subtotal >= FREE_DELIVERY_THRESHOLD,
  };
}

function updateCartDelivery(subtotal) {
  const select = document.getElementById('delivery-zone');
  if (!select) return;
  const zone = deliveryZones.find((entry) => entry.id === select.value);
  const feeElement = document.getElementById('delivery-fee');
  const totalElement = document.getElementById('cart-total');
  const resultElement = document.getElementById('delivery-result');
  if (!zone) {
    feeElement.textContent = 'À confirmer';
    totalElement.textContent = money(subtotal);
    resultElement.textContent = 'Choisissez une zone pour afficher les frais et le délai.';
    return;
  }
  const delivery = deliveryCost(zone, subtotal);
  feeElement.textContent = delivery.isFree || delivery.fee === 0 ? 'Offerte' : deliveryMoney(delivery.fee);
  totalElement.textContent = money(subtotal + delivery.fee);
  resultElement.textContent = `${delivery.isFree ? 'Livraison offerte · ' : ''}Délai indicatif : ${zone.delay}.`;
}

function publicImageUrl(product) {
  const imageUrl = new URL(product.image, document.baseURI);
  if (!['http:', 'https:'].includes(imageUrl.protocol)
    || ['localhost', '127.0.0.1', '::1'].includes(imageUrl.hostname)) {
    return 'Photo du produit visible sur le site';
  }
  return imageUrl.href;
}

function whatsappProductLink(product) {
  const message = `Salam Najma Shop, je souhaite connaître le prix et la disponibilité de ${product.name}.\nPhoto : ${publicImageUrl(product)}`;
  return `https://wa.me/${WA}?text=${encodeURIComponent(message)}`;
}

function observeEntranceAnimations() {
  if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  document.body.classList.add('motion-ready');
  if (!entranceObserver) {
    entranceObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('revealed');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
  }
  document.querySelectorAll('.section-head, .category, .product-card, .editorial, .page-hero, .faq details, .contact-card, .summary, .cart-item, .shipping-card')
    .forEach((element) => {
      if (!element.classList.contains('reveal-observed')) {
        element.classList.add('reveal-observed');
        entranceObserver.observe(element);
      }
    });
}

function setupThemeToggle() {
  const savedTheme = localStorage.getItem('najmaTheme');
  document.documentElement.dataset.theme = savedTheme === 'dark' ? 'dark' : 'light';
  document.querySelectorAll('.head-actions').forEach((actions) => {
    if (actions.querySelector('.theme-toggle')) return;
    const button = document.createElement('button');
    button.className = 'theme-toggle';
    button.type = 'button';
    button.addEventListener('click', () => {
      const nextTheme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
      document.documentElement.dataset.theme = nextTheme;
      localStorage.setItem('najmaTheme', nextTheme);
      updateThemeToggle(button, nextTheme);
    });
    actions.insertBefore(button, actions.querySelector('.cart-button'));
    updateThemeToggle(button, document.documentElement.dataset.theme);
  });
}

function updateThemeToggle(button, theme) {
  const nextMode = theme === 'dark' ? 'clair' : 'sombre';
  button.textContent = theme === 'dark' ? '☀' : '☾';
  button.setAttribute('aria-label', `Passer en mode ${nextMode}`);
  button.title = `Passer en mode ${nextMode}`;
}

function initializeShippingCalculator() {
  const zoneSelect = document.getElementById('shipping-zone');
  const amountInput = document.getElementById('shipping-subtotal');
  const tableBody = document.getElementById('delivery-rates');
  if (!zoneSelect || !amountInput || !tableBody) return;

  zoneSelect.insertAdjacentHTML('beforeend', deliveryZones.map((zone) => (
    `<option value="${zone.id}">${zone.name}</option>`
  )).join(''));
  tableBody.innerHTML = deliveryZones.map((zone) => `
    <tr>
      <td>${zone.name}</td>
      <td>${zone.price === 0 ? 'Gratuit' : deliveryMoney(zone.price)}</td>
      <td>${zone.delay}</td>
    </tr>`).join('');

  const savedZone = localStorage.getItem('najmaDeliveryZone') || '';
  zoneSelect.value = deliveryZones.some((zone) => zone.id === savedZone) ? savedZone : '';
  amountInput.addEventListener('input', updateShippingEstimate);
  zoneSelect.addEventListener('change', () => {
    localStorage.setItem('najmaDeliveryZone', zoneSelect.value);
    updateShippingEstimate();
  });
  updateShippingEstimate();
}

function updateShippingEstimate() {
  const zone = deliveryZones.find((entry) => entry.id === document.getElementById('shipping-zone').value);
  const subtotal = Math.max(0, Number(document.getElementById('shipping-subtotal').value) || 0);
  const result = document.getElementById('shipping-estimate');
  if (!zone) {
    result.textContent = 'Choisissez une zone pour afficher le tarif.';
    result.classList.remove('has-estimate');
    return;
  }
  const delivery = deliveryCost(zone, subtotal);
  result.innerHTML = `<span>Frais de livraison</span><strong>${delivery.isFree || delivery.fee === 0 ? 'Offerte' : deliveryMoney(delivery.fee)}</strong><span>Délai indicatif</span><strong>${zone.delay}</strong>${subtotal ? `<span>Total estimé</span><strong>${deliveryMoney(subtotal + delivery.fee)}</strong>` : ''}`;
  result.classList.add('has-estimate');
}

function renderCart() {
  const element = document.getElementById('cart-content');
  if (!element) return;

  const cart = readCart().filter((item) => products.some((product) => (
    product.id === item.id && product.available && product.price !== null
  )));
  if (!cart.length) {
    element.innerHTML = `
      <div class="empty">
        <div style="font-size:42px">♡</div>
        <h2 class="page-title">Votre panier est vide</h2>
        <p>Découvrez nos pièces et laissez-vous tenter.</p>
        <a class="btn" href="boutique.html">Découvrir la boutique</a>
      </div>`;
    return;
  }

  let total = 0;
  const rows = cart.map((item) => {
    const product = products.find((entry) => entry.id === item.id);
    const subtotal = product.price * item.qty;
    total += subtotal;
    return `
      <div class="cart-item">
        <img src="${escapeHtml(product.image)}" alt="${escapeHtml(product.name)}">
        <div>
          <h3>${escapeHtml(product.name)}</h3>
          <p>${money(product.price)} · Quantité :
            <button class="icon-btn" onclick="cartQty('${product.id}', -1)" aria-label="Diminuer la quantité">−</button>
            ${item.qty}
            <button class="icon-btn" onclick="cartQty('${product.id}', 1)" aria-label="Augmenter la quantité">+</button>
          </p>
          <button class="icon-btn" style="font-size:10px;text-decoration:underline" onclick="removeCart('${product.id}')">Supprimer</button>
        </div>
        <strong>${money(subtotal)}</strong>
      </div>`;
  }).join('');

  element.innerHTML = `
    <div class="cart-layout">
      <div>${rows}</div>
      <aside class="summary">
        <h3>Récapitulatif</h3>
        <div class="summary-line"><span>Sous-total</span><strong>${money(total)}</strong></div>
        <label class="delivery-label" for="delivery-zone">Votre zone de livraison</label>
        <select id="delivery-zone" class="field">
          <option value="">Choisir une zone</option>
          ${deliveryZones.map((zone) => `<option value="${zone.id}">${zone.name}</option>`).join('')}
        </select>
        <p id="delivery-result" class="delivery-result" aria-live="polite"></p>
        <div class="summary-line"><span>Livraison</span><strong id="delivery-fee">À confirmer</strong></div>
        <div class="summary-line" style="font-weight:700;font-size:15px"><span>Total estimé</span><strong id="cart-total">${money(total)}</strong></div>
        <button class="btn btn-rose" onclick="checkout()">Commander sur WhatsApp →</button>
        <p class="shipping-note">Livraison offerte dès 25 000 FCFA à Abidjan et ses environs.</p>
      </aside>
    </div>`;
  const zoneSelect = document.getElementById('delivery-zone');
  zoneSelect.value = localStorage.getItem('najmaDeliveryZone') || '';
  zoneSelect.addEventListener('change', () => {
    localStorage.setItem('najmaDeliveryZone', zoneSelect.value);
    updateCartDelivery(total);
  });
  updateCartDelivery(total);
  observeEntranceAnimations();
}

function cartQty(id, amount) {
  const cart = readCart();
  const item = cart.find((entry) => entry.id === id);
  if (item) item.qty = Math.max(1, item.qty + amount);
  saveCart(cart);
  renderCart();
}

function removeCart(id) {
  saveCart(readCart().filter((item) => item.id !== id));
  renderCart();
}

function checkout() {
  const cart = readCart().filter((item) => products.some((product) => (
    product.id === item.id && product.available && product.price !== null
  )));
  if (!cart.length) return;
  const lines = cart.map((item) => {
    const product = products.find((entry) => entry.id === item.id);
    return `${product.name} x${item.qty} — ${money(product.price * item.qty)}\nPhoto : ${publicImageUrl(product)}`;
  });
  const subtotal = cart.reduce((sum, item) => (
    sum + products.find((product) => product.id === item.id).price * item.qty
  ), 0);
  const zone = deliveryZones.find((entry) => entry.id === localStorage.getItem('najmaDeliveryZone'));
  const delivery = zone ? deliveryCost(zone, subtotal) : null;
  const message = [
    'Salam Najma Shop, je souhaite passer cette commande :',
    ...lines,
    '',
    `Sous-total produits : ${money(subtotal)}`,
    zone ? `Livraison (${zone.name}) : ${delivery.fee === 0 ? 'Offerte' : deliveryMoney(delivery.fee)} — ${zone.delay}` : 'Merci de me confirmer le tarif de livraison selon ma zone.',
    zone ? `Total estimé : ${deliveryMoney(subtotal + delivery.fee)}` : '',
    '',
    'Merci de confirmer la disponibilité des articles.',
  ].join('\n');
  window.open(`https://wa.me/${WA}?text=${encodeURIComponent(message)}`, '_blank', 'noopener');
}

function personalizeBranding() {
  document.querySelectorAll('.logo').forEach((logo) => {
    logo.innerHTML = `<img src="${image('najmashop_logo.png')}" alt=""><span>Najma<small>HIJABS · VOILES</small></span>`;
    logo.setAttribute('aria-label', 'Najma Shop');
  });

  const announcement = document.querySelector('.announcement');
  if (announcement) {
    announcement.innerHTML = `<a class="shipping-offer" href="livraison.html#tarifs"><span aria-hidden="true">✦</span> Livraison offerte dès ${deliveryMoney(FREE_DELIVERY_THRESHOLD)} à Abidjan et ses environs <span aria-hidden="true">→</span></a>`;
  }
  const heroPanel = document.querySelector('.hero-panel');
  if (heroPanel && !heroPanel.querySelector('.hero-mascot')) {
    const mascot = document.createElement('img');
    mascot.className = 'hero-mascot';
    mascot.src = image('najma_img.jpeg');
    mascot.alt = 'La mascotte Najma Shop en hijab violet';
    mascot.fetchPriority = 'high';
    heroPanel.append(mascot);
  }
  document.querySelectorAll('.head-actions a[aria-label="Panier"]').forEach((link) => {
    link.classList.add('cart-button');
    link.setAttribute('aria-label', 'Ouvrir mon panier');
    link.innerHTML = `${CART_ICON}<span class="cart-label">Panier</span><span class="count">0</span>`;
  });
  document.querySelectorAll('.head-actions a[aria-label="Rechercher"]').forEach((link) => link.remove());
  const primaryNav = document.querySelector('.navlinks');
  if (primaryNav && !primaryNav.querySelector('[data-admin-link]')) {
    const adminLink = document.createElement('a');
    adminLink.href = '/admin/';
    adminLink.className = 'admin-nav-link';
    adminLink.dataset.adminLink = '';
    adminLink.textContent = 'Administration';
    primaryNav.append(adminLink);
  }
  document.querySelectorAll('.mobile-nav a[href="panier.html"]').forEach((link) => {
    link.classList.add('mobile-cart-link');
    const icon = link.querySelector('b');
    if (icon) icon.innerHTML = CART_ICON;
    if (!link.querySelector('.mobile-count')) {
      const badge = document.createElement('span');
      badge.className = 'count mobile-count';
      badge.setAttribute('aria-hidden', 'true');
      link.appendChild(badge);
    }
  });

  document.querySelectorAll('.filters .filter').forEach((button) => {
    if (button.dataset.cat === 'Beauté') {
      button.dataset.cat = 'Soins visage';
      button.textContent = 'Soins visage';
    }
  });
  document.querySelectorAll('a[href*="cat="]').forEach((link) => {
    const url = new URL(link.href, location.href);
    if (url.searchParams.get('cat') === 'Beauté') {
      url.searchParams.set('cat', 'Soins visage');
      link.href = `${url.pathname.split('/').pop()}${url.search}`;
    }
    if (link.textContent.trim() === 'Beauté') link.textContent = 'Soins visage';
  });
  document.querySelectorAll('.category').forEach((category) => {
    const link = category.getAttribute('href') || '';
    const isNewCategory = link === 'boutique.html';
    if (isNewCategory) {
      category.href = 'boutique.html?cat=Hijabs';
      category.querySelector('span').textContent = 'Hijabs ↗';
    }
    const imageName = isNewCategory
      ? 'WhatsApp Image 2026-12-30 at 08.49.54 (3).jpeg'
      : link.includes('Voiles')
      ? 'WhatsApp Image 2026-12-30 at 08.49.54.jpeg'
      : link.includes('Sandales')
        ? 'WhatsApp Image 2026-12-30 at 08.49.54 (18).jpeg'
        : link.includes('Beaut') || link.includes('Soins')
          ? 'WhatsApp Image 2026-12-30 at 08.49.54 (4).jpeg'
          : 'WhatsApp Image 2026-12-30 at 08.49.55.jpeg';
    const label = category.querySelector('span');
    if (label?.textContent.includes('Beauté')) label.textContent = 'Soins visage ↗';
    const categoryImage = category.querySelector('img');
    if (categoryImage) {
      categoryImage.src = image(imageName);
      categoryImage.alt = label?.textContent.trim().replace(' ↗', '') || 'Collection Najma Shop';
    }
  });

  const heroCopy = document.querySelector('.hero p');
  if (heroCopy) {
    heroCopy.textContent = 'Hijabs, voiles, sandales et soins visage : découvrez une sélection délicate pour révéler votre élégance au quotidien.';
  }
  document.querySelectorAll('.editorial-copy p').forEach((paragraph) => {
    if (paragraph.textContent.includes('Najma Shop est une boutique')) {
      paragraph.textContent = 'Najma Shop est une boutique dédiée aux femmes qui aiment associer élégance, simplicité et soin de soi. Retrouvez une sélection de hijabs, voiles, sandales et soins visage pour accompagner votre quotidien.';
    }
  });
  document.querySelectorAll('.editorial img').forEach((editorialImage) => {
    editorialImage.src = image('WhatsApp Image 2026-12-30 at 08.49.54 (3).jpeg');
  });
  document.querySelectorAll('.footer-grid > div:last-child p').forEach((contact) => {
    contact.innerHTML = 'WhatsApp : +225 07 59 38 77 00<br>TikTok : <a href="https://www.tiktok.com/@najmashop3" target="_blank" rel="noopener">@najmashop3</a>';
  });
  const footerContact = document.querySelector('.footer-grid > div:last-child');
  if (footerContact && !footerContact.querySelector('[data-admin-link]')) {
    const adminLink = document.createElement('a');
    adminLink.href = '/admin/';
    adminLink.dataset.adminLink = '';
    adminLink.setAttribute('aria-label', 'Ouvrir l’administration Najma Shop');
    adminLink.textContent = 'Espace administration →';
    footerContact.append(document.createElement('br'), adminLink);
  }
  document.querySelectorAll('.footer-grid > div:first-child p').forEach((paragraph) => {
    if (paragraph.textContent.includes('Une sélection pensée')) {
      paragraph.innerHTML = "L'élégance qui vous couvre, le soin qui vous révèle.<br>Hijabs, voiles, sandales et soins choisis avec attention.";
    }
  });
  document.querySelectorAll('.footer-grid > div').forEach((column) => {
    if (column.querySelector('h4')?.textContent.trim() !== 'Explorer'
      || column.querySelector('a[href*="cat=Hijabs"]')) return;
    const hijabLink = document.createElement('a');
    hijabLink.href = 'boutique.html?cat=Hijabs';
    hijabLink.textContent = 'Hijabs';
    const paragraph = column.querySelector('p');
    if (paragraph) {
      paragraph.append(document.createElement('br'), hijabLink);
    }
  });
  document.querySelectorAll('.contact-grid p').forEach((contact) => {
    if (contact.textContent.includes('@najmashop3')) {
      contact.innerHTML = '♪ TikTok : <a href="https://www.tiktok.com/@najmashop3" target="_blank" rel="noopener"><b>@najmashop3</b></a>';
    }
  });
  document.querySelectorAll('a[target="_blank"]').forEach((link) => {
    link.rel = 'noopener';
  });
  initializeFloatingAdvisor();
  const filters = document.querySelector('.filters');
  if (filters && !filters.querySelector('[data-cat="Hijabs"]')) {
    const hijabFilter = document.createElement('button');
    hijabFilter.className = 'filter';
    hijabFilter.dataset.cat = 'Hijabs';
    hijabFilter.textContent = 'Hijabs';
    filters.append(hijabFilter);
  }
  observeEntranceAnimations();
}

function normalizeProducts(catalogue) {
  if (!catalogue || !Array.isArray(catalogue.products)) {
    throw new Error('Le fichier catalogue doit contenir une liste « products ».');
  }
  const usedIds = new Set();
  return catalogue.products.map((entry, index) => {
    if (!entry || typeof entry !== 'object' || typeof entry.name !== 'string' || !entry.name.trim()
      || typeof entry.category !== 'string' || typeof entry.image !== 'string' || !entry.image.trim()) {
      throw new Error(`Le produit numéro ${index + 1} contient des champs obligatoires invalides.`);
    }
    const id = String(entry.id || entry.name)
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLocaleLowerCase('fr')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || `produit-${index + 1}`;
    if (usedIds.has(id)) throw new Error(`La référence produit « ${id} » est en double.`);
    usedIds.add(id);

    const price = entry.price === '' || entry.price === null || entry.price === undefined
      ? null
      : Number(entry.price);
    if (price !== null && (!Number.isFinite(price) || price < 0)) {
      throw new Error(`Le prix du produit « ${entry.name} » n’est pas valide.`);
    }
    const pricePrefix = typeof entry.pricePrefix === 'string' ? entry.pricePrefix.trim() : '';
    return {
      id,
      name: entry.name.trim(),
      category: entry.category.trim(),
      price,
      priceLabel: price === null ? 'Prix sur demande' : `${pricePrefix ? `${pricePrefix} ` : ''}${money(price)}`,
      tag: String(entry.tag || 'À découvrir'),
      image: entry.image.trim(),
      desc: String(entry.desc || ''),
      available: entry.available !== false,
    };
  });
}

function showCatalogueError() {
  const message = '<p class="catalogue-error" role="alert">La boutique ne peut pas charger son catalogue pour le moment. Merci de réessayer plus tard ou de nous contacter sur WhatsApp.</p>';
  ['featured', 'shop-products', 'product-detail'].forEach((id) => {
    const element = document.getElementById(id);
    if (element) element.innerHTML = message;
  });
}

function initializePage() {
  personalizeBranding();
  setupThemeToggle();
  updateCount();
  renderFeatured();
  renderShop();
  renderProduct();
  renderCart();
  initializeShippingCalculator();

  document.querySelectorAll('.menu-toggle').forEach((button) => {
    button.setAttribute('aria-expanded', 'false');
    button.addEventListener('click', () => {
      const nav = document.querySelector('.navlinks');
      const isOpen = nav.classList.toggle('open');
      button.setAttribute('aria-expanded', String(isOpen));
    });
  });
  const currentPage = location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('.navlinks a').forEach((link) => {
    if (link.getAttribute('href') === currentPage) {
      link.classList.add('active');
      link.setAttribute('aria-current', 'page');
    }
  });
  document.querySelectorAll('.mobile-nav a').forEach((link) => {
    if (link.getAttribute('href') === currentPage) {
      link.classList.add('active');
      link.setAttribute('aria-current', 'page');
    }
  });

  document.querySelectorAll('.filter').forEach((button) => {
    button.addEventListener('click', () => {
      const query = button.dataset.cat === 'Tous' ? '' : `?cat=${encodeURIComponent(button.dataset.cat)}`;
      history.replaceState({}, '', `boutique.html${query}`);
      renderShop();
    });
  });
  document.getElementById('search-product')?.addEventListener('input', renderShop);
  document.getElementById('sort-products')?.addEventListener('change', renderShop);

  document.getElementById('contact-form')?.addEventListener('submit', (event) => {
    event.preventDefault();
    const details = new FormData(event.currentTarget);
    const message = `Salam Najma Shop, ${details.get('name')} vous contacte.\n${details.get('message')}\nTéléphone : ${details.get('phone')}`;
    window.open(`https://wa.me/${WA}?text=${encodeURIComponent(message)}`, '_blank', 'noopener');
  });
  observeEntranceAnimations();
}

document.addEventListener('DOMContentLoaded', async () => {
  try {
    const response = await fetch('data/products.json', { cache: 'no-store' });
    if (!response.ok) throw new Error(`Catalogue indisponible (HTTP ${response.status}).`);
    products = normalizeProducts(await response.json());
    initializePage();
  } catch (error) {
    console.error('Impossible de charger le catalogue Najma Shop.', error);
    showCatalogueError();
  }
});
