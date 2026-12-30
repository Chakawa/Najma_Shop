NAJMA SHOP — BOUTIQUE EN LIGNE

Pages publiques : index.html, boutique.html, produit.html, panier.html, apropos.html, contact.html et livraison.html.
Catalogue : data/products.json.
Paramètres de contact et livraison : data/settings.json.
Administration personnalisée : /admin/.

ADMINISTRATION ET MISE EN LIGNE
Le tableau de bord utilise Netlify Identity pour l’authentification et une Netlify Function pour enregistrer les changements sur GitHub. Les jetons restent côté serveur; aucun secret GitHub ne doit être ajouté au navigateur ou partagé dans un message.

Configuration requise dans Netlify :
1. Connecte le site au dépôt GitHub Chakawa/Najma_Shop et à la branche main.
2. Active Netlify Identity, puis configure GitHub comme fournisseur de connexion externe. Ajoute chaque administrateur comme utilisateur Netlify Identity.
3. Crée un jeton GitHub fine-grained limité au dépôt Chakawa/Najma_Shop, avec uniquement le droit Contents: Read and write. Enregistre-le comme variable secrète GITHUB_TOKEN dans les variables d’environnement Netlify, avec la portée Functions.
4. Configure aussi les variables GITHUB_REPOSITORY=Chakawa/Najma_Shop, GITHUB_BRANCH=main et ADMIN_EMAILS=adresse-admin@example.com. Pour plusieurs administrateurs, sépare les adresses par des virgules. Utilise l’adresse associée au compte Netlify Identity.
5. Redéploie le site après avoir ajouté les variables.
6. Ouvre https://najma-shop.netlify.app/admin/ et connecte-toi avec une adresse présente dans ADMIN_EMAILS.

Le tableau de bord permet de créer, modifier et supprimer des produits, gérer le stock, les catégories, les prix et les photos JPEG/PNG/WebP (3 Mo maximum), ainsi que modifier le numéro WhatsApp et les zones/tarifs/délais de livraison. Chaque enregistrement crée un commit sur main; Netlify lance ensuite un nouveau déploiement. Attends la fin du déploiement puis actualise la boutique.

Dans le dépôt GitHub, le site étant dans le dossier najma-shop/, les modifications du tableau de bord sont enregistrées dans najma-shop/data/ et les nouvelles photos dans najma-shop/assets/img/products/.

Les visuels nommés « test-…-fictif.svg » sont des images fictives de démonstration; retire les produits de test après vérification.

Les guides visiteurs apparaissent à la première visite et peuvent être rouverts depuis « Parler avec Najma ». Une animation festive de petites étoiles/confettis tombe pendant les fêtes de fin d’année et se désactive si le visiteur a activé la réduction des animations de son appareil.

WhatsApp ne permet pas à un lien wa.me de joindre automatiquement les fichiers image. Le message prérempli peut contenir un lien vers la photo. Le site ne traite pas de paiement en ligne.

Pour tester localement, lance le site avec un serveur web depuis ce dossier. Le catalogue et les paramètres sont chargés avec fetch; l’administration nécessite un déploiement Netlify avec Identity, la fonction et les variables secrètes configurées.
