NAJMA SHOP — BOUTIQUE EN LIGNE

Pages : index.html, boutique.html, produit.html, panier.html, apropos.html, contact.html et livraison.html.
Catalogue administrable : data/products.json.
Panneau d'administration : /admin/ (Netlify CMS / Decap CMS).
Les visiteurs voient un guide d'accueil à leur première visite; ils peuvent le revoir depuis « Parler avec Najma ». L’administration propose également un guide d’utilisation.

ADMINISTRATION ET MISE EN LIGNE
Le panneau se trouve sur /admin/ et utilise le backend GitHub pour Chakawa/Najma_Shop, branche main.
1. Vérifie que le site Netlify est connecté au dépôt GitHub Chakawa/Najma_Shop et qu’il publie la branche main.
2. Configure le fournisseur OAuth GitHub utilisé par Decap CMS. Chaque administrateur doit avoir un compte GitHub autorisé à écrire dans le dépôt.
3. Ouvre https://TON-SITE.netlify.app/admin/ et connecte-toi avec le compte GitHub autorisé.
4. Ouvre « Gérer les produits » pour afficher les fiches du catalogue. Utilise « + » pour en ajouter; renseigne le nom, la catégorie, le prix en FCFA et la photo. Le montant affiché est calculé automatiquement; le préfixe facultatif sert seulement à ajouter « Dès » ou « À partir de ». Tu peux choisir un visuel de test dans assets/img/products/.
5. Pour marquer un produit en rupture, ouvre sa fiche et décoche « Disponible à la vente ». Pour supprimer un article, utilise l'icône Supprimer.
6. Dans « Paramètres boutique », tu peux modifier le numéro WhatsApp, le seuil de livraison offerte, les zones, tarifs et délais.
7. Clique sur « Publish » pour enregistrer les changements et déclencher leur déploiement.

Les nouveaux fichiers photo ajoutés depuis le panneau sont enregistrés dans assets/img/products/. Les trois visuels nommés « test-…-fictif.svg » sont des images fictives de démonstration; retire les articles de test après vérification. Les produits actuels sont chargés depuis data/products.json.

Personnalisation du site :
- Numéro WhatsApp, tarifs, zones, délais et seuil de livraison offerte : collection « Paramètres boutique » dans l’administration, enregistrée dans data/settings.json.
- Mode sombre : bouton en haut de page, préférence conservée dans le navigateur.
- Images du site et logo : assets/img/.
- Couleurs et mise en page : assets/style.css.

Pour tester localement, lance le site avec un serveur web local depuis ce dossier : le catalogue est chargé avec fetch et ne peut pas être lu en ouvrant directement index.html (file://). L'administration nécessite le site publié sur Netlify avec l’authentification GitHub configurée.

Les prix et disponibilités doivent être vérifiés avant publication. WhatsApp ne permet pas à un lien wa.me de joindre automatiquement les fichiers image ; le message prérempli contient des liens vers les photos. Le site ne traite pas de paiement en ligne.
