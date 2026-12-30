NAJMA SHOP — BOUTIQUE EN LIGNE

Pages : index.html, boutique.html, produit.html, panier.html, apropos.html, contact.html et livraison.html.
Catalogue administrable : data/products.json.
Panneau d'administration : /admin/ (Netlify CMS / Decap CMS).

ADMINISTRATION ET MISE EN LIGNE
Le panneau se trouve sur /admin/. La configuration actuelle utilise le backend GitHub pour le dépôt Chakawa/Najma_Shop, branche main.
1. Vérifie que le site Netlify est connecté à ce dépôt GitHub et publie les dernières modifications de la branche main.
2. Configure le fournisseur d'authentification GitHub utilisé par Decap CMS. Chaque administrateur doit avoir un compte GitHub autorisé à écrire dans le dépôt.
3. Après le déploiement, ouvre https://TON-SITE.netlify.app/admin/ et connecte-toi avec le compte GitHub autorisé.
4. Pour ajouter un produit, ouvre « Catalogue produits » puis utilise le bouton « + »; renseigne le nom, la catégorie, le prix et la photo. Tu peux choisir un des visuels de test dans assets/img/products/.
5. Pour marquer un produit en rupture, ouvre sa fiche et décoche « En stock — disponible à la vente ». Le produit reste visible avec la mention « Rupture de stock », mais ne peut plus être ajouté au panier.
6. Pour retirer complètement un produit, utilise l'icône Supprimer sur sa fiche dans la liste. Clique ensuite sur « Publish » pour enregistrer les changements et déclencher leur déploiement.

Les nouveaux fichiers photo ajoutés depuis le panneau sont enregistrés dans assets/img/products/. Les trois visuels nommés « test-…-fictif.svg » sont des images fictives de démonstration; retire les articles de test après vérification. Les produits actuels sont chargés depuis data/products.json.

Personnalisation du site :
- Numéro WhatsApp : const WA dans assets/app.js et les liens wa.me des pages HTML.
- Tarifs, zones et seuil de livraison offerte : constantes deliveryZones et FREE_DELIVERY_THRESHOLD dans assets/app.js.
- Mode sombre : bouton en haut de page, préférence conservée dans le navigateur.
- Images du site et logo : assets/img/.
- Couleurs et mise en page : assets/style.css.

Pour tester localement, lance le site avec un serveur web local depuis ce dossier : le catalogue est chargé avec fetch et ne peut pas être lu en ouvrant directement index.html (file://). L'administration nécessite le site publié sur Netlify et le fournisseur GitHub configuré.

Les prix et disponibilités doivent être vérifiés avant publication. WhatsApp ne permet pas à un lien wa.me de joindre automatiquement les fichiers image ; le message prérempli contient des liens vers les photos. Le site ne traite pas de paiement en ligne.
