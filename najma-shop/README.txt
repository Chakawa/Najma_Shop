NAJMA SHOP — BOUTIQUE EN LIGNE

Pages : index.html, boutique.html, produit.html, panier.html, apropos.html, contact.html et livraison.html.
Catalogue administrable : data/products.json.
Panneau d'administration : /admin/ (Netlify CMS / Decap CMS).

MISE EN LIGNE ET ACTIVATION DE L'ADMINISTRATION
1. Crée un dépôt Git depuis le dossier Najma Shop (celui qui contient index.html, assets/, data/, admin/ et netlify.toml), puis pousse la branche main sur GitHub ou GitLab.
2. Dans Netlify, importe ce dépôt. netlify.toml configure le dossier publié sur "." et aucun build n'est nécessaire.
3. Dans les paramètres Netlify du site, active Identity puis Git Gateway. Régle l'inscription des utilisateurs sur « Invite only » et invite uniquement l'adresse e-mail de l'administrateur.
4. Après le déploiement, ouvre https://TON-SITE.netlify.app/admin/ et connecte-toi avec l'invitation reçue.
5. Pour ajouter ou modifier un article, ouvre « Catalogue produits ». Coche « Disponible à la vente » pour le proposer, décoche-le pour le marquer indisponible, ou supprime l'article pour le retirer du catalogue. Clique sur « Publish » pour enregistrer les changements et déclencher leur déploiement.

Les nouveaux fichiers photo ajoutés depuis le panneau sont enregistrés dans assets/img/products/. Les produits actuels sont déjà chargés depuis data/products.json.

Personnalisation du site :
- Numéro WhatsApp : const WA dans assets/app.js et les liens wa.me des pages HTML.
- Tarifs, zones et seuil de livraison offerte : constantes deliveryZones et FREE_DELIVERY_THRESHOLD dans assets/app.js.
- Mode sombre : bouton en haut de page, préférence conservée dans le navigateur.
- Images du site et logo : assets/img/.
- Couleurs et mise en page : assets/style.css.

Pour tester localement, lance le site avec un serveur web local depuis ce dossier : le catalogue est chargé avec fetch et ne peut pas être lu en ouvrant directement index.html (file://). L'administration exige le site publié sur Netlify avec Identity et Git Gateway activés.

Les prix et disponibilités doivent être vérifiés avant publication. WhatsApp ne permet pas à un lien wa.me de joindre automatiquement les fichiers image ; le message prérempli contient des liens vers les photos. Le site ne traite pas de paiement en ligne.
